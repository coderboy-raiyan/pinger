import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { TEST_CONFIG, type InfoResponse, type SdpMessage, type ServerErrorCode, type SessionResponse, type UploadStats } from '@speedtest/shared';
import { answerLossTest, type RtcOptions } from './loss.ts';
import { SessionStore, type Session } from './sessions.ts';

export interface AppOptions {
  /** Web origins allowed to run tests against this server. */
  webOrigins: string[];
  maxSessions: number;
  rtc?: RtcOptions;
  /** Where this server is, for the map. */
  location?: InfoResponse['location'];
}

const MAX_SDP_BYTES = 64 * 1024;
/** Random, so no proxy, VPN or modem can compress it and inflate the result. */
const PAYLOAD = randomBytes(1024 * 1024);

export function createTestServer(options: AppOptions): Server {
  const sessions = new SessionStore(options.maxSessions);

  const server = createServer((req, res) => {
    const origin = req.headers.origin;
    if (origin && options.webOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      // Lets the browser read precise network timings for latency.
      res.setHeader('Timing-Allow-Origin', origin);
    }
    res.setHeader('Vary', 'Origin');
    res.setHeader('Cache-Control', 'no-store, no-transform');

    route(req, res).catch((error: unknown) => {
      if (res.headersSent || res.destroyed) return void res.destroy();
      console.error(error);
      fail(res, 400, 'bad-request');
    });
  });

  async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const [root, id, action] = url.pathname.slice(1).split('/');

    if (req.method === 'GET' && (root === 'ping' || root === 'health') && !id) {
      res.setHeader('Content-Type', 'text/plain');
      res.end('ok');
      return;
    }
    if (req.method === 'GET' && root === 'info' && !id) {
      // An IPv4 visitor on a dual-stack socket shows up as ::ffff:1.2.3.4.
      const ip = (req.socket.remoteAddress ?? '').replace(/^::ffff:/, '');
      return json(res, {
        ip,
        family: ip.includes(':') ? 'IPv6' : 'IPv4',
        ...(options.location && { location: options.location }),
      } satisfies InfoResponse);
    }
    if (root !== 'session') return fail(res, 404, 'not-found');

    if (!id) {
      if (req.method !== 'POST') return fail(res, 404, 'not-found');
      const created = sessions.create();
      if (!created) return fail(res, 503, 'busy');
      return json(res, { id: created.id } satisfies SessionResponse);
    }

    const session = sessions.get(id);
    if (!session) return fail(res, 404, 'unknown-session');

    switch (`${req.method} ${action}`) {
      case 'GET download':
        return download(session, Number(url.searchParams.get('bytes')), res);
      case 'POST upload':
        return upload(session, req, res);
      case 'GET upload':
        return json(res, { bytes: session.uploadBytes, t: performance.now() } satisfies UploadStats);
      case 'POST loss': {
        if (session.lossStarted) return fail(res, 400, 'bad-request');
        session.lossStarted = true;
        const offer = await readText(req, MAX_SDP_BYTES);
        const sdp = await answerLossTest(offer, session.ended.signal, options.rtc);
        return json(res, { sdp } satisfies SdpMessage);
      }
      case 'POST end':
        sessions.end(id);
        res.statusCode = 204;
        res.end();
        return;
      default:
        return fail(res, 404, 'not-found');
    }
  }

  server.on('close', () => sessions.endAll());
  return server;
}

function download(session: Session, bytes: number, res: ServerResponse): void {
  const { maxBytes, maxRequestBytes } = TEST_CONFIG.throughput;
  if (!Number.isInteger(bytes) || bytes < 1 || bytes > maxRequestBytes) return fail(res, 400, 'bad-request');
  if (session.downloadBytes + bytes > maxBytes) return fail(res, 403, 'data-cap');
  session.downloadBytes += bytes;

  destroyOnEnd(session, res);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', bytes);
  let left = bytes;
  const write = () => {
    while (left > 0) {
      const chunk = left >= PAYLOAD.length ? PAYLOAD : PAYLOAD.subarray(0, left);
      left -= chunk.length;
      if (!res.write(chunk)) {
        if (left > 0) res.once('drain', write);
        break;
      }
    }
    if (left === 0) res.end();
  };
  write();
}

function upload(session: Session, req: IncomingMessage, res: ServerResponse): void {
  const { maxBytes, maxRequestBytes } = TEST_CONFIG.throughput;
  // Node's parser guarantees the body is never longer than Content-Length.
  const bytes = Number(req.headers['content-length']);
  const refuse = (status: number, code: ServerErrorCode) => {
    res.setHeader('Connection', 'close');
    fail(res, status, code);
  };
  if (!Number.isInteger(bytes) || bytes < 1 || bytes > maxRequestBytes) return refuse(400, 'bad-request');
  if (session.uploadReserved + bytes > maxBytes) return refuse(403, 'data-cap');
  session.uploadReserved += bytes;

  destroyOnEnd(session, res);
  req.on('data', (chunk: Buffer) => {
    session.uploadBytes += chunk.length;
  });
  req.on('end', () => {
    res.statusCode = 204;
    res.end();
  });
}

/** Ending a session cuts its open transfers, so a time limit really is a limit. */
function destroyOnEnd(session: Session, res: ServerResponse): void {
  const destroy = () => res.destroy();
  session.ended.signal.addEventListener('abort', destroy, { once: true });
  res.once('close', () => session.ended.signal.removeEventListener('abort', destroy));
}

async function readText(req: IncomingMessage, maxBytes: number): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('request body too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function json(res: ServerResponse, body: unknown): void {
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

function fail(res: ServerResponse, status: number, error: ServerErrorCode): void {
  res.statusCode = status;
  json(res, { error });
}
