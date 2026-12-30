import type { Metadata } from 'next';
import { Hanken_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import { SITE_NAME } from '../lib/site.ts';
import './globals.css';

const font = Hanken_Grotesk({ subsets: ['latin'], variable: '--font' });

export const metadata: Metadata = {
  title: `${SITE_NAME}: internet speed test`,
  description: 'Measure your download and upload speed, ping, jitter and packet loss.',
};

/** Applies a saved theme before the first paint, so the page does not flash. */
const themeScript = `try{const t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
