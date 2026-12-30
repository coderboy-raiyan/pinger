export const SITE_NAME = 'Pinger';

export const TEST_SERVER_URL = (process.env.NEXT_PUBLIC_TEST_SERVER_URL ?? 'http://127.0.0.1:4000').replace(/\/$/, '');

const { hostname, host } = new URL(TEST_SERVER_URL);
export const TEST_SERVER_HOST = host;
export const IS_LOCAL_SERVER = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
