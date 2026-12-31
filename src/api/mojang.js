const fetch = require('node-fetch');
const uuidCache = new Map();
const nameCache = new Map();
const CACHE_TTL = 86400000;
async function uuidToName(arg) {
  if (!arg) {
    return null;
  }
  const entry = uuidCache.get(arg);
  if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.name;
  }
  try {
    const res = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${arg}`);
    if (!res.ok) {
      return null;
    }
    const data = await res.json();
    uuidCache.set(arg, { name: data.name, timestamp: Date.now() });
    return data.name;
  } catch (error) {
    return null;
  }
}
async function nameToUuid(arg) {
  if (!arg) {
    return null;
  }
  const entry = nameCache.get(arg.toLowerCase());
  if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.uuid;
  }
  try {
    const res = await fetch(`https://api.mojang.com/users/profiles/minecraft/${arg}`);
    if (!res.ok) {
      return null;
    }
    const data = await res.json();
    nameCache.set(arg.toLowerCase(), { uuid: data.id, timestamp: Date.now() });
    return data.id;
  } catch (error) {
    return null;
  }
}
module.exports = { uuidToName, nameToUuid };
