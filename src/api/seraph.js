const https = require('https');
const seraphCache = new Map();
const CACHE_TTL = 600000;
setInterval(() => {
  const now = Date.now();
  for (const [value, value2] of seraphCache.entries()) {
    if (now - value2.timestamp > CACHE_TTL) {
      seraphCache.delete(value);
    }
  }
  if (seraphCache.size > 500) {
    const sliced = Array.from(seraphCache.keys()).slice(0, 100);
    sliced.forEach((arg) => seraphCache.delete(arg));
  }
}, CACHE_TTL);
function createSeraphClient(apiKey) {
  return async function fetchSeraph(arg) {
    if (!apiKey || !arg) {
      return null;
    }
    const cleanUuid = arg.replace(/-/g, '');
    const entry = seraphCache.get(cleanUuid);
    if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
      return entry.data;
    }
    const options = {
      hostname: 'api.seraph.si',
      path: `/${cleanUuid}/blacklist?key=${apiKey}`,
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'seraph-api-key': apiKey,
      },
    };
    return new Promise((resolve) => {
      const requestResult = https.request(options, (arg) => {
        let data = '';
        arg.on('data', (arg) => {
          const data2 = data;
          const value = data2 + arg;
          return (data = value);
        });
        arg.on('end', () => {
          try {
            const data2 = JSON.parse(data);
            seraphCache.set(cleanUuid, { data: data2, timestamp: Date.now() });
            resolve(data2);
          } catch (err) {
            resolve(null);
          }
        });
      });
      requestResult.on('error', (arg) => {
        resolve(null);
      });
      requestResult.end();
    });
  };
}
module.exports = { createSeraphClient };
