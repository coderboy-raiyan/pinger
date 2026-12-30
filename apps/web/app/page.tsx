import { SpeedTest } from '../components/speed-test.tsx';
import { ThemeToggle } from '../components/theme-toggle.tsx';
import { SITE_NAME } from '../lib/site.ts';

export default function Page() {
  return (
    <div className="page">
      <header className="header">
        <h1 className="brand">{SITE_NAME}</h1>
        <ThemeToggle />
      </header>
      <main>
        <SpeedTest />
      </main>
    </div>
  );
}
