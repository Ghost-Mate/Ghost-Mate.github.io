// Cloudflare Workers origin for ephemeral live rooms.
export const PLAY_SERVER_URL = 'https://ghostmate-matchmaking.m-sp030436910.workers.dev';
export const onlineConfigured = () => /^https:\/\/[a-z0-9.-]+\.workers\.dev$/i.test(PLAY_SERVER_URL);
