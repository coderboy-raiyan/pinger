import type { InfoResponse } from '@speedtest/shared';
import { TEST_SERVER_URL } from './site.ts';

/** GeoJS is a free lookup service. Asking it tells it the visitor's IP address. */
const LOOKUP_URL = 'https://get.geojs.io/v1/ip/geo.json';

export interface Visitor {
  ip: string;
  city?: string;
  country?: string;
  /** Provider name and AS number. */
  provider?: string;
  asn?: number;
  latitude?: number;
  longitude?: number;
}

export async function lookUpVisitor(signal: AbortSignal): Promise<Visitor> {
  const res = await fetch(LOOKUP_URL, { signal, referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error(`lookup failed: ${res.status}`);
  const data = (await res.json()) as Record<string, unknown>;
  const text = (key: string) => (typeof data[key] === 'string' && data[key] ? (data[key] as string) : undefined);
  const number = (key: string) => (Number.isFinite(Number(data[key] ?? NaN)) ? Number(data[key]) : undefined);
  const ip = text('ip');
  if (!ip) throw new Error('lookup gave no address');
  return {
    ip,
    city: text('city'),
    country: text('country'),
    provider: text('organization_name'),
    asn: number('asn'),
    latitude: number('latitude'),
    longitude: number('longitude'),
  };
}

export async function askServer(signal: AbortSignal): Promise<InfoResponse> {
  const res = await fetch(`${TEST_SERVER_URL}/info`, { signal, cache: 'no-store' });
  if (!res.ok) throw new Error(`server info failed: ${res.status}`);
  return (await res.json()) as InfoResponse;
}
