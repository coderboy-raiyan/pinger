import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
import { Header } from '../components/header.tsx';
import { Motion } from '../components/motion.tsx';
import { SITE_NAME } from '../lib/site.ts';

export const metadata: Metadata = {
  title: `${SITE_NAME}: internet speed test`,
  description: 'Measure your download and upload speed, ping, jitter and packet loss.',
};

/** Applies a saved theme before the first paint, so the page does not flash. Dark unless chosen. */
const themeScript = `try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch{}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Motion>
          <div className="page">
            <Header />
            <main>{children}</main>
            <footer className="footer">
              <p>© 2026 {SITE_NAME}</p>
              <nav aria-label="Footer">
                <Link href="/">Home</Link>
                <Link href="/about">About</Link>
                <Link href="/privacy">Privacy</Link>
              </nav>
            </footer>
          </div>
        </Motion>
      </body>
    </html>
  );
}
