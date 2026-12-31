const fetch = require('node-fetch');
const hypixelCache = new Map();
const CACHE_TTL = 86400000;
setInterval(() => {
  const now = Date.now();
  for (const [value, value2] of hypixelCache.entries()) {
    if (now - value2.timestamp > CACHE_TTL) {
      hypixelCache.delete(value);
    }
  }
  if (hypixelCache.size > 500) {
    const sliced = Array.from(hypixelCache.keys()).slice(0, 100);
    sliced.forEach((arg) => hypixelCache.delete(arg));
  }
}, CACHE_TTL);
function createHypixelClient(apiKey) {
  return async function getHypixelPlayerData(value, value2 = 2) {
    if (!apiKey) {
      console.warn('[Hypixel] Missing API key');
      return null;
    }
    const entry = hypixelCache.get(value);
    if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
      return entry.data;
    }
    const value3 = `https://api.hypixel.net/v2/player?key=${apiKey}&name=${encodeURIComponent(value)}`;
    try {
      const res = await fetch(value3);
      if (!res.ok) {
        console.warn(`[Hypixel] HTTP ${res.status} for ${value}`);
        if (value2 > 0 && res.status === 429) {
          await new Promise((arg) => setTimeout(arg, 1000));
          return getHypixelPlayerData(value, value2 - 1);
        }
        return null;
      }
      const data = await res.json();
      if (!data.success) {
        console.warn(`[Hypixel] API failed for ${value}: ${data.cause || 'unknown'}`);
        return null;
      }
      hypixelCache.set(value, { data, timestamp: Date.now() });
      return data;
    } catch (error) {
      console.error(`[Hypixel] Network error for ${value}: ${error.message}`);
      if (value2 > 0) {
        await new Promise((arg) => setTimeout(arg, 1000));
        return getHypixelPlayerData(value, value2 - 1);
      }
      return null;
    }
  };
}
module.exports = { createHypixelClient };
