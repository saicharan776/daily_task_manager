// Normalize incoming Vercel Node-style handlers to a WHATWG Request
// @ts-ignore
import server from "../dist/server/server.js";

function nodeHeadersToRecord(nodeHeaders: any) {
  const out: Record<string, string> = {};
  if (!nodeHeaders) return out;
  for (const key of Object.keys(nodeHeaders)) {
    const val = nodeHeaders[key];
    if (Array.isArray(val)) out[key] = val.join(',');
    else if (val !== undefined) out[key] = String(val);
  }
  return out;
}

export default async function onRequest(request: any) {
  // If Vercel invoked with Node `req` object (path-only `url`), convert to full Request
  try {
    if (request && typeof request === 'object' && 'url' in request && !(request instanceof Request)) {
      const proto = (request.headers && (request.headers['x-forwarded-proto'] || request.headers['x-forwarded-protocol'])) || 'https';
      const host = (request.headers && (request.headers['x-forwarded-host'] || request.headers['host'])) || '';
      const fullUrl = `${proto}://${host}${request.url}`;
      const init: RequestInit = { method: request.method, headers: nodeHeadersToRecord(request.headers) };
      // If body stream is present, let Request consume it via req
      if (request.body) init.body = request.body;
      request = new Request(fullUrl, init as RequestInit);
    }
  } catch (e) {
    // fallthrough to let the server produce an error page
  }

  return server.fetch(request);
}
