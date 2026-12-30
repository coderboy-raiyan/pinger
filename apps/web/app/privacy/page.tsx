import type { Metadata } from 'next';
import { SITE_NAME } from '../../lib/site.ts';

export const metadata: Metadata = { title: `Privacy at ${SITE_NAME}` };

export default function Privacy() {
  return (
    <article className="prose">
      <h1>Privacy</h1>
      <p>{SITE_NAME} has no accounts and no database. Your results are not stored on our server.</p>
      <h2>Who receives your IP address</h2>
      <ul>
        <li>
          <strong>Our test server</strong>, to run the test.
        </li>
        <li>
          <strong>GeoJS</strong>, as soon as the page opens, to estimate your city and find your provider.
        </li>
        <li>
          <strong>OpenFreeMap</strong>, as soon as the page opens, to load the map around that position.
        </li>
      </ul>
      <h2>What stays in your browser</h2>
      <p>
        Your theme choice and the main numbers of your last test, which the Compare button uses. Clearing this site’s data
        in your browser removes both.
      </p>
      <h2>Sharing</h2>
      <p>Nothing goes to X or Facebook unless you press their buttons.</p>
    </article>
  );
}
