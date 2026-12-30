import { SpeedTest } from '../components/speed-test.tsx';

export default function Page() {
  return (
    <>
      <h1 className="visually-hidden">Internet speed test</h1>
      <SpeedTest />
    </>
  );
}
