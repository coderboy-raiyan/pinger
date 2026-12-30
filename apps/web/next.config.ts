import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { NextConfig } from 'next';

// The map library starts its worker from a web address, which bundling breaks, so serve a copy.
const publicDir = path.join(import.meta.dirname, 'public');
mkdirSync(publicDir, { recursive: true });
copyFileSync(
  createRequire(import.meta.url).resolve('maplibre-gl/dist/maplibre-gl-worker.mjs'),
  path.join(publicDir, 'maplibre-gl-worker.mjs'),
);

const config: NextConfig = {
  transpilePackages: ['@speedtest/shared'],
  turbopack: { root: path.join(import.meta.dirname, '../..') },
};

export default config;
