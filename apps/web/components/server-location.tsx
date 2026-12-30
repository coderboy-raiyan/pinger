'use client';

import type { Map as MapView } from 'maplibre-gl';
import { animate, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { InfoResponse } from '@speedtest/shared';
import { askServer, lookUpVisitor, type Visitor } from '../lib/network.ts';
import { IS_LOCAL_SERVER, TEST_SERVER_HOST } from '../lib/site.ts';
import { Icon, Info, type IconName } from './icons.tsx';
import { rise } from './motion.tsx';

/** Longitude first, as map libraries expect. */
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
    visitor?.latitude !== undefined && visitor.longitude !== undefined ? [visitor.longitude, visitor.latitude] : undefined;
  // A server on this computer is wherever the visitor is.
  const there: Position | undefined = server?.location
    ? [server.location.longitude, server.location.latitude]
    : IS_LOCAL_SERVER
      ? you
      : undefined;
  const failed = visitor === undefined ? <Loading /> : 'Unavailable: the lookup service did not answer';

  return (
    <motion.section className="location" variants={rise}>
      <h2>
        Server Location <Info>Your position and provider are estimated from your IP address by GeoJS.</Info>
      </h2>
      <div className="panel">
        <LocationMap
          you={you}
          server={there}
          youLabel={['You', [visitor?.city, visitor?.country].filter(Boolean).join(', ')].filter(Boolean).join(': ')}
          serverLabel={`Test server: ${server?.location?.city ?? (IS_LOCAL_SERVER ? 'this computer' : TEST_SERVER_HOST)}`}
        />
        <ul>
          <Fact icon="connection" name="Connected via">
            {server ? server.family : server === undefined ? <Loading /> : `Unavailable: no reply from ${TEST_SERVER_HOST}`}
          </Fact>
          <Fact icon="building" name="Server location:">
            {server?.location?.city ?? (IS_LOCAL_SERVER ? 'This computer' : 'Not set')}
          </Fact>
          <Fact icon="network" name="Your network:">
            {visitor?.provider ?? (visitor ? 'Not known' : failed)}
            {visitor?.asn && (
              <>
                {' ('}
                <a href={`https://bgp.he.net/AS${visitor.asn}`} target="_blank" rel="noreferrer">
                  AS{visitor.asn}
                </a>
                )
              </>
            )}
          </Fact>
          <Fact icon="window" name="Your IP address:">
            {visitor ? (
              <a href={`https://bgp.he.net/ip/${visitor.ip}`} target="_blank" rel="noreferrer">
                {visitor.ip}
              </a>
            ) : (
              failed
            )}
          </Fact>
        </ul>
      </div>
    </motion.section>
  );
}

/** Shimmers where text will appear. */
function Loading() {
  return (
    <span className="skeleton">
      <span className="visually-hidden">Looking up…</span>
    </span>
  );
}

function Fact({ icon, name, children }: { icon: IconName; name: string; children: ReactNode }) {
  return (
    <li>
      <Icon name={icon} />
      <span>
        {name}&ensp;{children}
      </span>
    </li>
  );
}

const PIN = '<svg viewBox="0 0 24 32"><path d="M12 0a11 11 0 0 1 11 11c0 8-11 21-11 21S1 19 1 11A11 11 0 0 1 12 0Z" fill="#ff6467"/><circle cx="12" cy="11" r="4" fill="#fff"/></svg>';
const SERVER = '<svg viewBox="0 0 32 24"><rect x="1" y="1" width="30" height="10" rx="3" fill="#f6821f"/><rect x="1" y="13" width="30" height="10" rx="3" fill="#f6821f"/><g fill="#fff"><circle cx="7" cy="6" r="2"/><circle cx="7" cy="18" r="2"/></g></svg>';

const styleUrl = () =>
  `https://tiles.openfreemap.org/styles/${document.documentElement.dataset.theme === 'light' ? 'positron' : 'dark'}`;

const RECENTER = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#333" stroke-width="2"><circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>';
/** How long the map service may take to answer. */
const MAP_TIMEOUT_MS = 15_000;

/** The dark style is close to black; lift the land and place names so they can be read. */
function brighten(map: MapView) {
  for (const { id, type } of map.getStyle().layers) {
    if (type === 'symbol' && id.startsWith('place_')) map.setPaintProperty(id, 'text-color', '#bdbdbd');
    if (type === 'background') map.setPaintProperty(id, 'background-color', '#191919');
    if (id === 'landuse_residential') map.setPaintProperty(id, 'fill-color', '#1d1d1d');
    if (id === 'highway_motorway_inner') map.setPaintProperty(id, 'line-color', '#3a3a3a');
    if (id === 'water') map.setPaintProperty(id, 'fill-color', '#303030');
    if (id === 'waterway') map.setPaintProperty(id, 'line-color', '#303030');
  }
}

function LocationMap(props: { you?: Position; server?: Position; youLabel: string; serverLabel: string }) {
  const { you, server, youLabel, serverLabel } = props;
  const element = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<string>();
  const [drawn, setDrawn] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([you ?? null, server ?? null, youLabel, serverLabel]);

  useEffect(() => {
    const [from, to, youText, serverText] = JSON.parse(key) as [Position | null, Position | null, string, string];
    let map: MapView | undefined;
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const close = () => {
      gone = true;
      clearTimeout(timer);
      themeWatch.disconnect();
      map?.remove();
      map = undefined;
    };
    const fail = (reason: string) => {
      if (gone) return;
      close();
      setFailed(reason);
    };
    const themeWatch = new MutationObserver(() => map?.setStyle(styleUrl()));

    // Loaded only in the browser, and only after the page itself.
    void import('maplibre-gl')
      .then(({ Map, Marker, NavigationControl, AttributionControl, LngLatBounds, Popup, setWorkerUrl }) => {
        if (gone || !element.current) return;
        setWorkerUrl(new URL('/maplibre-gl-worker.mjs', location.href).href);
        const view = new Map({
          container: element.current,
          style: styleUrl(),
          center: from ?? to ?? [0, 20],
          zoom: from || to ? 6 : 0,
          attributionControl: false,
          // On a touch screen one finger must still scroll the page, so moving the map takes two.
          cooperativeGestures: matchMedia('(pointer: coarse)').matches,
        });
        map = view;
        // Without a style there is nothing to show. Later errors, such as one missing tile, leave a usable map.
        const noAnswer = () => fail('the map service did not answer.');
        timer = setTimeout(noAnswer, MAP_TIMEOUT_MS);
        view.on('error', noAnswer);
        view.once('style.load', () => {
          clearTimeout(timer);
          view.off('error', noAnswer);
          view.on('error', ({ error }) => console.warn('map', error));
        });
        view.addControl(new AttributionControl({ compact: true }), 'bottom-right');
        // The credits start open, then fold into their button.
        setTimeout(() => element.current?.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'), 5000);
        view.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');
        themeWatch.observe(document.documentElement, { attributeFilter: ['data-theme'] });

        // The styles name a few icons they do not ship; draw nothing in their place.
        view.setMissingStyleImageResolver((id) => void view.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) }));

        view.once('load', () => setDrawn(true));
        view.on('style.load', () => {
          if (document.documentElement.dataset.theme !== 'light') brighten(view);
          if (!from || !to) return;
          view.addSource('route', {
            type: 'geojson',
            data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [from, to] } },
          });
          view.addLayer({ id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#ff6467', 'line-width': 1.5 } });
        });

        const mark = (at: Position, html: string, className: string, anchor: 'bottom' | 'top' | 'center', label: string) => {
          const outer = document.createElement('div');
          outer.className = className;
          outer.title = label;
          outer.setAttribute('aria-label', label);
          outer.setAttribute('role', 'button');
          // The library moves the outer element, so only the inner one may be animated.
          const inner = document.createElement('div');
          inner.innerHTML = html;
          outer.append(inner);
          new Marker({ element: outer, anchor })
            .setLngLat(at)
            .setPopup(new Popup({ offset: anchor === 'bottom' ? 26 : 16, closeButton: false }).setText(label))
            .addTo(view);
          animate(inner, { y: [-24, 0], opacity: [0, 1] }, { type: 'spring', bounce: 0.5, delay: 0.4 });
        };
        if (to) mark(to, SERVER, 'marker-server', String(from) !== String(to) ? 'center' : 'top', serverText);
        if (from) mark(from, PIN, 'marker-you', 'bottom', youText);

        const bounds = [from, to].filter((p): p is Position => p !== null);
        if (bounds.length) {
          const recenter = (duration: number) =>
            view.fitBounds(bounds.reduce((b, p) => b.extend(p), new LngLatBounds(bounds[0]!, bounds[0]!)), {
              padding: 60,
              maxZoom: 8.2,
              duration,
            });
          recenter(1600);
          const group = document.createElement('div');
          group.className = 'maplibregl-ctrl maplibregl-ctrl-group recenter';
          const button = document.createElement('button');
          button.type = 'button';
          button.title = 'Back to the pins';
          button.setAttribute('aria-label', button.title);
          button.innerHTML = RECENTER;
          button.onclick = () => recenter(700);
          group.append(button);
          view.addControl({ onAdd: () => group, onRemove: () => group.remove() }, 'bottom-right');
        }
      })
      .catch((error: unknown) => {
        // Most likely no WebGL.
        console.warn('map unavailable', error);
        fail('this browser could not draw it.');
      });

    return close;
  }, [key, attempt]);

  if (failed) {
    const retry = () => {
      setFailed(undefined);
      setDrawn(false);
      setAttempt(attempt + 1);
    };
    return (
      <div className="map map-failed">
        <p>
          Map unavailable: {failed}{' '}
          <button type="button" className="link" onClick={retry}>
            Try again
          </button>
        </p>
      </div>
    );
  }
  return <div ref={element} className="map" data-loading={!drawn || undefined} role="region" aria-label="Map of your position and the test server" />;
}
