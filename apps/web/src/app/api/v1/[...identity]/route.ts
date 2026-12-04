import type { NextRequest } from 'next/server';
import {
  forwardIdentityRequest,
  identityBodyLimit,
  identityFailure,
} from '@/lib/identity-transport';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function readBody(request: NextRequest) {
  if (!request.body) return undefined;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > identityBodyLimit) {
        await reader.cancel();
        return identityFailure(413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

async function handle(request: NextRequest) {
  const length = request.headers.get('content-length');
  if (length && Number(length) > identityBodyLimit) return identityFailure(413);
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (
    body?.byteLength &&
    !/^application\/json(?:\s*;\s*charset\s*=\s*utf-8)?$/i.test(
      request.headers.get('content-type') ?? '',
    )
  ) {
    return identityFailure(415);
  }
  return forwardIdentityRequest({
    method: request.method,
    path: request.nextUrl.pathname + request.nextUrl.search,
    headers: request.headers,
    body,
    kind: 'browser',
  });
}

export {
  handle as GET,
  handle as POST,
  handle as PATCH,
  handle as PUT,
  handle as DELETE,
};
