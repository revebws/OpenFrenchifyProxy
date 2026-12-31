const fetch = require('node-fetch');
const pingCache = new Map();
const CACHE_TTL = 86400000;
setInterval(() => {
  const now = Date.now();
  for (const [value, value2] of pingCache.entries()) {
    if (now - value2.timestamp > CACHE_TTL) {
      pingCache.delete(value);
    }
  }
  if (pingCache.size > 500) {
    const sliced = Array.from(pingCache.keys()).slice(0, 100);
    sliced.forEach((arg) => pingCache.delete(arg));
  }
}, CACHE_TTL);
function createWinstreakClient(apiKey) {
  return async function fetchPing(arg) {
    if (!apiKey) {
      return null;
    }
    const entry = pingCache.get(arg);
    if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
      return entry.ping;
    }
    try {
      const res = await fetch(`https://api.winstreak.ws/v1/player/ping?key=${apiKey}&player=${arg}`, {
        headers: { 'User-Agent': 'Frenchify Proxy' },
      });
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      if (!data?.average?.average) {
        return null;
      }
      const ping2 = Math.round(data.average.average);
      pingCache.set(arg, { ping: ping2, timestamp: Date.now() });
      return ping2;
    } catch {
      return null;
    }
  };
}
module.exports = { createWinstreakClient };
