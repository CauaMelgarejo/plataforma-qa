import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../database/generated/client';
import { IdentityDatabase } from '../database/identity-database';
import {
  configuredNumber,
  digest,
  IdentityRateExceeded,
  MINUTE,
} from './auth-settings';
import { databaseClock } from './identity-audit';

type Rule = { key: Uint8Array<ArrayBuffer>; maximum: number; interval: number };
type Bucket = { eventsAt: Date[]; pendingReservations: Record<string, number> };
type StoredBucket = {
  eventMilliseconds: number[];
  pendingReservations: Record<string, number>;
};
export type LoginReservation = { rule: Rule; id: string };

function makeRule(
  scope: string,
  subject: string,
  maximum: number,
  minutes: number,
): Rule {
  return {
    key: Uint8Array.from(digest('rate:' + scope, subject)),
    maximum,
    interval: minutes * MINUTE,
  };
}

async function lockBucket(tx: Prisma.TransactionClient, rule: Rule) {
  await tx.$executeRaw`INSERT INTO "RateLimitBucket" ("keyHash", "expiresAt") VALUES (${rule.key}, clock_timestamp())
    ON CONFLICT ("keyHash") DO NOTHING`;
  // Epoch arithmetic keeps the limiter independent of the connection's timestamp display zone.
  const rows = await tx.$queryRaw<StoredBucket[]>`
    SELECT ARRAY(
      SELECT round(extract(epoch FROM occurred_at) * 1000)::double precision
      FROM unnest("eventsAt") AS events(occurred_at)
    ) AS "eventMilliseconds", "pendingReservations"
    FROM "RateLimitBucket"
    WHERE "keyHash" = ${rule.key} FOR UPDATE
  `;
  const bucket = rows[0];
  if (!bucket) throw new Error('Contador indisponível.');
  return {
    eventsAt: bucket.eventMilliseconds.map((timestamp) => new Date(timestamp)),
    pendingReservations: bucket.pendingReservations,
  };
}

function recent(bucket: Bucket, rule: Rule, now: Date) {
  bucket.eventsAt = bucket.eventsAt.filter(
    (at) => at.getTime() > now.getTime() - rule.interval,
  );
  bucket.pendingReservations = Object.fromEntries(
    Object.entries(bucket.pendingReservations).filter(
      ([, until]) => until > now.getTime(),
    ),
  );
  return bucket;
}

async function save(
  tx: Prisma.TransactionClient,
  rule: Rule,
  bucket: Bucket,
  now: Date,
) {
  const expires = Math.max(
    now.getTime(),
    ...bucket.eventsAt.map((entry) => entry.getTime() + rule.interval),
    ...Object.values(bucket.pendingReservations),
  );
  await tx.rateLimitBucket.update({
    where: { keyHash: rule.key },
    data: { ...bucket, expiresAt: new Date(expires) },
  });
}

async function consume(tx: Prisma.TransactionClient, rule: Rule) {
  const row = await lockBucket(tx, rule);
  const now = await databaseClock(tx);
  const bucket = recent(row, rule, now);
  const limited = bucket.eventsAt.length >= rule.maximum;
  if (!limited) bucket.eventsAt.push(now);
  await save(tx, rule, bucket, now);
  if (!limited) return undefined;
  const earliest = Math.min(...bucket.eventsAt.map((entry) => entry.getTime()));
  return Math.max(
    1,
    Math.ceil((earliest + rule.interval - now.getTime()) / 1000),
  );
}

@Injectable()
export class IdentityRateLimit {
  constructor(private readonly db: IdentityDatabase) {}

  private async take(rule: Rule) {
    return this.db.$transaction((tx) => consume(tx, rule));
  }

  private async enforce(rule: Rule) {
    const retryAfter = await this.take(rule);
    if (retryAfter !== undefined) throw new IdentityRateExceeded(retryAfter);
  }

  async csrfOrigin() {
    return this.enforce(
      makeRule(
        'csrf:origin',
        'loopback',
        configuredNumber('AUTH_CSRF_MAX', 60),
        15,
      ),
    );
  }

  async tokenOrigin(context: 'invitation' | 'recovery') {
    return this.enforce(
      makeRule(
        'token:' + context,
        'loopback',
        configuredNumber('AUTH_TOKEN_MAX', 20),
        15,
      ),
    );
  }

  async resetRequest(email: string) {
    await this.enforce(
      makeRule(
        'reset:origin',
        'loopback',
        configuredNumber('AUTH_RESET_ORIGIN_MAX', 15),
        60,
      ),
    );
    const retryAfter = await this.take(
      makeRule(
        'reset:account',
        email,
        configuredNumber('AUTH_RESET_ACCOUNT_MAX', 3),
        60,
      ),
    );
    return retryAfter === undefined;
  }

  async invitationActor(userId: string) {
    return this.enforce(
      makeRule(
        'invite:actor',
        userId,
        configuredNumber('AUTH_INVITE_ACTOR_MAX', 30),
        60,
      ),
    );
  }

  async invitationResend(email: string) {
    return this.enforce(
      makeRule(
        'invite:resend',
        email,
        configuredNumber('AUTH_INVITE_RESEND_MAX', 3),
        60,
      ),
    );
  }

  async activity(sessionId: string) {
    return this.enforce(
      makeRule(
        'session:activity',
        sessionId,
        configuredNumber('AUTH_ACTIVITY_MAX', 60),
        15,
      ),
    );
  }

  async passwordChange(userId: string) {
    return this.enforce(
      makeRule(
        'password:change',
        userId,
        configuredNumber('AUTH_PASSWORD_CHANGE_MAX', 10),
        15,
      ),
    );
  }

  async login(email: string): Promise<LoginReservation | undefined> {
    await this.enforce(
      makeRule(
        'login:origin',
        'loopback',
        configuredNumber('AUTH_LOGIN_ORIGIN_MAX', 30),
        15,
      ),
    );
    const rule = makeRule(
      'login:account',
      email,
      configuredNumber('AUTH_LOGIN_ACCOUNT_MAX', 5),
      15,
    );
    return this.db.$transaction(async (tx) => {
      const row = await lockBucket(tx, rule);
      const now = await databaseClock(tx);
      const bucket = recent(row, rule, now);
      if (
        bucket.eventsAt.length +
          Object.keys(bucket.pendingReservations).length >=
        rule.maximum
      )
        return undefined;
      const id = randomUUID();
      bucket.pendingReservations[id] =
        now.getTime() +
        configuredNumber('AUTH_LOGIN_LEASE_SECONDS', 90, 600) * 1000;
      await save(tx, rule, bucket, now);
      return { rule, id };
    });
  }

  async finishLogin(
    tx: Prisma.TransactionClient,
    reservation: LoginReservation,
    valid: boolean,
  ) {
    const { rule, id } = reservation;
    const row = await lockBucket(tx, rule);
    const now = await databaseClock(tx);
    const bucket = recent(row, rule, now);
    if (bucket.pendingReservations[id] === undefined) return false;
    delete bucket.pendingReservations[id];
    if (!valid) bucket.eventsAt.push(now);
    await save(tx, rule, bucket, now);
    return true;
  }
}
