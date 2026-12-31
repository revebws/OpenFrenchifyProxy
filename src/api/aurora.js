const fetch = require('node-fetch');
const auroraCache = new Map();
const CACHE_TTL = 600000;
setInterval(() => {
  const now = Date.now();
  for (const [value, value2] of auroraCache.entries()) {
    if (now - value2.timestamp > CACHE_TTL) {
      auroraCache.delete(value);
    }
  }
  if (auroraCache.size > 500) {
    const sliced = Array.from(auroraCache.keys()).slice(0, 100);
    sliced.forEach((arg) => auroraCache.delete(arg));
  }
}, CACHE_TTL);
function createAuroraCombinedClient(getApiKey) {
  return async function queryAuroraCombined(value, value2, value3 = 200, value4 = 5) {
    const value5 = typeof getApiKey === 'function' ? getApiKey() : getApiKey;
    if (!value5 || value === undefined || value === null || value2 === undefined || value2 === null) {
      return null;
    }
    const trimmed = String(value).replace(/,/g, '').trim();
    const trimmed2 = String(value2).replace(/,/g, '').trim();
    const value6 = `combined:${trimmed}:${trimmed2}:${value3}:${value4}`;
    const entry = auroraCache.get(value6);
    if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
      return entry.data;
    }
    const value7 = new URL('https://bordic.xyz/api/v2/resources/lookup/combined');
    value7.searchParams.set('key', value5);
    value7.searchParams.set('finals', trimmed);
    value7.searchParams.set('beds', trimmed2);
    value7.searchParams.set('range', String(value3));
    value7.searchParams.set('max', String(value4));
    try {
      const res = await fetch(value7.toString(), { headers: { 'User-Agent': 'Frenchify Proxy' } });
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      auroraCache.set(value6, { data, timestamp: Date.now() });
      return data;
    } catch {
      return null;
    }
  };
}
function createAuroraClient(getApiKey) {
  return async function queryAurora(value, value2, value3 = 200, value4 = 5) {
    const value5 = typeof getApiKey === 'function' ? getApiKey() : getApiKey;
    if (!value5 || !value || value2 === undefined || value2 === null) {
      return null;
    }
    const lower = String(value).toLowerCase();
    const trimmed = String(value2).replace(/,/g, '').trim();
    const value6 = `${lower}:${trimmed}:${value3}:${value4}`;
    const entry = auroraCache.get(value6);
    if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
      return entry.data;
    }
    const value7 = new URL(`https://bordic.xyz/api/v2/resources/lookup/${lower}`);
    value7.searchParams.set('key', value5);
    value7.searchParams.set('value', trimmed);
    value7.searchParams.set('range', String(value3));
    value7.searchParams.set('max', String(value4));
    try {
      const res = await fetch(value7.toString(), { headers: { 'User-Agent': 'Frenchify Proxy' } });
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      auroraCache.set(value6, { data, timestamp: Date.now() });
      return data;
    } catch {
      return null;
    }
  };
}
module.exports = { createAuroraClient, createAuroraCombinedClient };
