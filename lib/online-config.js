// Set this to the deployed Cloudflare Worker origin, for example:
// https://ghostmate-matchmaking.<your-account>.workers.dev
export const PLAY_SERVER_URL = '';
export const onlineConfigured = () => /^https:\/\/[a-z0-9.-]+\.workers\.dev$/i.test(PLAY_SERVER_URL);

