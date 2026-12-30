import type { Metadata } from 'next';
import { Hanken_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import { SITE_NAME } from '../lib/site.ts';
import 'leaflet/dist/leaflet.css';
import './globals.css';

const font = Hanken_Grotesk({ subsets: ['latin'], variable: '--font' });

export const metadata: Metadata = {
  title: `${SITE_NAME}: internet speed test`,
  description: 'Measure your download and upload speed, ping, jitter and packet loss.',
};

/** Applies a saved theme before the first paint, so the page does not flash. Dark unless chosen. */
const themeScript = `try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch{}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={font.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
