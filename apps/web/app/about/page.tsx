import type { Metadata } from 'next';
import { SITE_NAME } from '../../lib/site.ts';

export const metadata: Metadata = { title: `About ${SITE_NAME}` };

export default function About() {
  return (
    <article className="prose">
      <h1>About {SITE_NAME}</h1>
      <p>
        {SITE_NAME} measures the connection between your browser and its test server: how fast data moves each way, how
        quickly small requests are answered, and how much data is lost.
      </p>
      <h2>What the numbers mean</h2>
      <ul>
        <li>
          <strong>Download and upload:</strong> the average speed once the transfer is up to full speed. Upload counts only
          data the server has received.
        </li>
        <li>
          <strong>Latency:</strong> the typical time for a small request to be answered.
        </li>
        <li>
          <strong>Jitter:</strong> how much latency changes from one request to the next.
        </li>
        <li>
          <strong>Packet loss:</strong> the share of small packets that never arrive.
        </li>
      </ul>
      <h2>For a fair result</h2>
      <p>Keep this tab visible during the test, and pause other downloads, uploads and video calls.</p>
    </article>
  );
}
