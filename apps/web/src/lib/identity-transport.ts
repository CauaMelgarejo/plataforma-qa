import 'server-only';

import { createHash, createHmac, randomBytes } from 'node:crypto';

const uuid = '[0-9a-fA-F-]{36}';
const project = '/projects/' + uuid;
const modulePath = project + '/modules/' + uuid;
const requirement = project + '/requirements/' + uuid;
const caseCollection = project + '/cases';
const testCase = caseCollection + '/' + uuid;
const executionCollection = project + '/test-executions';
const planCollection = project + '/test-plans';
const testPlan = planCollection + '/' + uuid;
const testSuite = testPlan + '/suites/' + uuid;
const member = project + '/members/' + uuid;
const itemCollection = requirement + '/(?:business-rules|acceptance-criteria)';
const routeRules: ReadonlyArray<readonly [string, string]> = [
  ['GET', '/auth/(?:csrf|me|sessions(?:/current)?)'],
  ['POST', '/auth/sessions(?:/current/activity)?'],
  ['DELETE', '/auth/sessions/(?:current|' + uuid + ')'],
  ['POST', '/auth/password/change'],
  ['POST', '/auth/password-reset/(?:requests|validate|complete)'],
  ['GET|POST', '/auth/invitations'],
  ['GET', '/auth/invitations/' + uuid],
  [
    'POST',
    '/auth/invitations/(?:(?:validate|accept)|' + uuid + '/(?:resend|revoke))',
  ],
  ['GET', '/users'],
  ['GET|PATCH', '/users/' + uuid],
  ['POST', '/users/' + uuid + '/(?:deactivate|reactivate|sessions/revoke-all)'],
  ['PUT', '/users/' + uuid + '/profile'],
  ['GET|POST', '/teams'],
  ['GET|PATCH', '/teams/' + uuid],
  ['POST', '/teams/' + uuid + '/archive'],
  ['GET', '/teams/' + uuid + '/members'],
  ['PUT|DELETE', '/teams/' + uuid + '/members/' + uuid],
  ['GET|POST', '/projects'],
  ['GET', '/projects/options/principals'],
  ['GET|PATCH', project],
  ['POST', project + '/(?:archive|reactivate)'],
  ['PUT', project + '/(?:depth-limit|principal)'],
  ['GET|POST', project + '/(?:members|teams|modules|requirements)'],
  ['GET', project + '/options/(?:members|teams)'],
  ['POST', member + '/end'],
  ['PUT', member + '/manager'],
  ['POST', project + '/teams/' + uuid + '/end'],
  ['PUT', project + '/modules/order'],
  ['GET|PATCH', modulePath],
  ['POST', modulePath + '/(?:move|archive|reactivate)'],
  ['GET', project + '/requirements/matrix'],
  ['GET|PATCH', requirement],
  ['GET', requirement + '/history'],
  ['GET', requirement + '/cases'],
  ['POST', requirement + '/(?:archive|reactivate)'],
  ['GET|POST', itemCollection],
  ['PUT', itemCollection + '/order'],
  ['PATCH', itemCollection + '/' + uuid],
  ['POST', itemCollection + '/' + uuid + '/(?:archive|reactivate)'],
  ['POST', project + '/recover'],
  ['GET|POST', caseCollection],
  ['GET', caseCollection + '/(?:settings|options/responsibles)'],
  ['PUT', caseCollection + '/settings/classifications/[A-Z][A-Z0-9_-]{0,39}'],
  ['PUT', caseCollection + '/settings/complexities/[1-9][0-9]{0,4}'],
  ['GET|PATCH', testCase],
  ['GET', testCase + '/(?:history|requirements)'],
  ['POST', testCase + '/(?:approve|archive|reactivate)'],
  ['PUT', testCase + '/requirements/' + uuid],
  ['GET|POST', executionCollection],
  ['GET', executionCollection + '/workspace'],
  ['GET|PATCH', executionCollection + '/' + uuid],
  ['GET', '/test-executions/active'],
  ['GET|POST', planCollection],
  ['GET', planCollection + '/library'],
  ['GET|PATCH', testPlan],
  ['GET', testPlan + '/history'],
  ['GET', testPlan + '/cases'],
  ['POST', testPlan + '/(?:suites|state)'],
  ['PATCH', testSuite],
  ['POST', testSuite + '/(?:move|archive)'],
  ['GET|POST|PUT', testSuite + '/cases'],
];

const routes = routeRules.map(([methods, path]) => ({
  methods: new Set(methods.split('|')),
  path: new RegExp('^/api/v1' + path + '$'),
}));

export const identityBodyLimit = 32_768;

export function identityFailure(status: 403 | 404 | 413 | 415 | 503) {
  const messages = {
    403: ['FORBIDDEN', 'Acesso negado.'],
    404: ['NOT_FOUND', 'Recurso não encontrado.'],
    413: ['PAYLOAD_TOO_LARGE', 'O conteúdo excede o limite permitido.'],
    415: ['UNSUPPORTED_MEDIA_TYPE', 'Tipo de mídia ou charset não suportado.'],
    503: ['SERVICE_UNAVAILABLE', 'Serviço temporariamente indisponível.'],
  };
  const [code, message] = messages[status];
  return Response.json(
    { code, message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

function serverOrigin(value: string | undefined) {
  const parsed = value && URL.canParse(value) ? new URL(value) : undefined;
  if (
    parsed &&
    ['http:', 'https:'].includes(parsed.protocol) &&
    !parsed.username &&
    !parsed.password &&
    parsed.pathname === '/' &&
    !parsed.hash &&
    !parsed.search
  ) {
    return parsed;
  }
}

function hash(value: Uint8Array | string) {
  return createHash('sha256').update(value).digest('hex');
}

function credentials(header: string | null) {
  return (header ?? '')
    .split(';')
    .map((cookie) => cookie.trim())
    .filter((cookie) => /^qa_(session|pre_auth)=/.test(cookie))
    .join('; ');
}

type IdentityRequest = {
  method: string;
  path: string;
  headers: Headers;
  body?: Uint8Array<ArrayBuffer>;
  kind: 'browser' | 'ssr';
};

export async function forwardIdentityRequest(input: IdentityRequest) {
  const pathname = input.path.split('?', 1)[0] ?? '';
  if (
    input.path.length > 2_048 ||
    !routes.some(
      ({ methods, path }) => methods.has(input.method) && path.test(pathname),
    ) ||
    (input.kind === 'ssr' &&
      (input.method !== 'GET' || input.path !== '/api/v1/auth/me'))
  ) {
    return identityFailure(404);
  }

  const origin =
    input.kind === 'browser' ? (input.headers.get('origin') ?? '') : '';
  const publicOrigin = process.env.AUTH_ORIGIN;
  const destination = serverOrigin(process.env.API_BASE_URL);
  const configuredKey = process.env.AUTH_BFF_KEY;
  if (
    !publicOrigin ||
    !destination ||
    !configuredKey ||
    !/^[\w-]{43}$/.test(configuredKey)
  ) {
    return identityFailure(503);
  }
  const key = Buffer.from(configuredKey, 'base64url');
  if (
    key.toString('base64url') !== configuredKey ||
    !serverOrigin(publicOrigin) ||
    (destination.protocol === 'http:' &&
      !['127.0.0.1', '::1', '[::1]'].includes(destination.hostname))
  ) {
    return identityFailure(503);
  }

  const read = input.method === 'GET';
  if (
    input.kind === 'browser' &&
    ((!read && origin !== publicOrigin) ||
      (origin !== '' && origin !== publicOrigin) ||
      (pathname === '/api/v1/auth/csrf' &&
        (['cross-site', 'same-site', 'none'].includes(
          input.headers.get('sec-fetch-site') ?? '',
        ) ||
          input.headers.get('sec-fetch-mode') === 'navigate')))
  ) {
    return identityFailure(403);
  }

  const cookie = credentials(input.headers.get('cookie'));
  const csrf =
    input.kind === 'browser' ? (input.headers.get('x-csrf-token') ?? '') : '';
  const time = String(Date.now());
  const nonce = randomBytes(16).toString('hex');
  const url = new URL(input.path, destination);
  const proof = JSON.stringify([
    input.kind,
    input.method,
    url.pathname + url.search,
    origin,
    time,
    nonce,
    hash(input.body ?? Buffer.alloc(0)),
    hash(cookie),
    hash(csrf),
  ]);
  const headers = new Headers({
    Accept: 'application/json',
    'X-QA-BFF-Kind': input.kind,
    'X-QA-BFF-Time': time,
    'X-QA-BFF-Nonce': nonce,
    'X-QA-BFF-Signature': createHmac('sha256', key).update(proof).digest('hex'),
  });
  if (origin) headers.set('Origin', origin);
  if (csrf) headers.set('X-CSRF-Token', csrf);
  if (cookie) headers.set('Cookie', cookie);
  if (input.body?.length) headers.set('Content-Type', 'application/json');

  try {
    const upstream = await fetch(url, {
      method: input.method,
      headers,
      body: input.body?.length ? input.body : undefined,
      signal: AbortSignal.timeout(12_000),
      cache: 'no-store',
      redirect: 'error',
    });
    const outgoing = new Headers({ 'Cache-Control': 'no-store' });
    for (const name of ['Content-Type', 'Retry-After']) {
      const value = upstream.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    for (const value of upstream.headers.getSetCookie()) {
      if (/^qa_(session|pre_auth)=/.test(value))
        outgoing.append('Set-Cookie', value);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: outgoing,
    });
  } catch {
    return identityFailure(503);
  }
}
