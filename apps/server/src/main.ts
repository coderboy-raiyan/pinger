import { createTestServer } from './app.ts';

const env = process.env;
const host = env.HOST ?? '127.0.0.1';
const port = Number(env.PORT ?? 4000);

const list = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean);

const server = createTestServer({
  webOrigins: list(env.WEB_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000'),
  maxSessions: Number(env.MAX_SESSIONS ?? 4),
  rtc: {
    portMin: env.RTC_PORT_MIN ? Number(env.RTC_PORT_MIN) : undefined,
    portMax: env.RTC_PORT_MAX ? Number(env.RTC_PORT_MAX) : undefined,
    iceServers: list(env.RTC_ICE_SERVERS ?? ''),
  },
});

server.listen(port, host, () => console.log(`Test server ready on http://${host}:${port}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
}
