'use client';

import { useEffect, useRef, useState } from 'react';
import type { InfoResponse } from '@speedtest/shared';
import { askServer, lookUpVisitor, type Visitor } from '../lib/network.ts';
import { IS_LOCAL_SERVER, TEST_SERVER_HOST } from '../lib/site.ts';
import { Info } from './icons.tsx';

type Position = [number, number];
/** undefined while loading, null if it failed. */
type Loaded<T> = T | null | undefined;

export function ServerLocation() {
  const [visitor, setVisitor] = useState<Loaded<Visitor>>();
  const [server, setServer] = useState<Loaded<InfoResponse>>();

  useEffect(() => {
    const stop = new AbortController();
    const load = <T,>(work: Promise<T>, set: (value: T | null) => void) =>
      work.then(set, () => stop.signal.aborted || set(null));
    void load(lookUpVisitor(stop.signal), setVisitor);
    void load(askServer(stop.signal), setServer);
    return () => stop.abort();
  }, []);

  const you: Position | undefined =
    visitor?.latitude !== undefined && visitor.longitude !== undefined ? [visitor.latitude, visitor.longitude] : undefined;
  // A server on this computer is wherever the visitor is.
  const there: Position | undefined = server?.location
    ? [server.location.latitude, server.location.longitude]
    : IS_LOCAL_SERVER
      ? you
      : undefined;
  const serverText = server?.location?.city ?? (IS_LOCAL_SERVER ? 'This computer' : 'Not set');
  const unknown = visitor === undefined ? 'Looking up…' : 'Unavailable: the lookup service could not be reached';

  return (
    <section className="location">
      <h2>
        Server Location <Info>Your position and provider are estimated from your IP address by GeoJS.</Info>
      </h2>
      <div className="panel">
        <Map you={you} server={there} />
        <dl>
          <div>
            <dt>Connected via:</dt>
            <dd>{server ? server.family : server === undefined ? '…' : `Unavailable: no reply from ${TEST_SERVER_HOST}`}</dd>
          </div>
          <div>
            <dt>Server location:</dt>
            <dd>{serverText}</dd>
          </div>
          <div>
            <dt>Your network:</dt>
            <dd>
              {visitor?.provider ? `${visitor.provider}${visitor.asn ? ` (AS${visitor.asn})` : ''}` : visitor ? 'Not known' : unknown}
            </dd>
          </div>
          <div>
            <dt>Your IP address:</dt>
            <dd>{visitor ? visitor.ip : unknown}</dd>
          </div>
          {visitor?.city && (
            <div>
              <dt>Near:</dt>
              <dd>
                {visitor.city}
                {visitor.country && `, ${visitor.country}`}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}

function Map({ you, server }: { you?: Position; server?: Position }) {
  const element = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([you, server]);

  useEffect(() => {
    const [from, to] = JSON.parse(key) as [Position | null, Position | null];
    let remove = () => {};
    let gone = false;
    // Leaflet needs a window, so it is loaded only in the browser.
    void import('leaflet').then(({ default: L }) => {
      if (gone || !element.current) return;
      const map = L.map(element.current, { scrollWheelZoom: false, zoomControl: false }).setView([20, 0], 1);
      remove = () => map.remove();
      L.control.zoom({ position: 'bottomright' }).addTo(map);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const pin = (at: Position, kind: string, title: string) =>
        L.marker(at, { icon: L.divIcon({ className: `pin pin-${kind}`, iconSize: [16, 16] }), title }).addTo(map);
      if (from) pin(from, 'you', 'You');
      if (to) pin(to, 'server', 'Test server');
      const points = [from, to].filter((p): p is Position => p !== null);
      if (from && to) L.polyline([from, to], { color: '#d9731a', weight: 2 }).addTo(map);
      if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 9 });
    });
    return () => {
      gone = true;
      remove();
    };
  }, [key]);

  return <div ref={element} className="map" aria-label="Map of your position and the test server" />;
}
