const UUID_REGEX = /^(.{8})(.{4})(.{4})(.{4})(.{12})$/;
function dashed(arg) {
  if (!arg || typeof arg !== 'string') {
    return null;
  }
  return arg.replace(UUID_REGEX, '$1-$2-$3-$4-$5');
}
function formatUUID(arg) {
  return dashed(arg);
}
function extractUUIDFromTexturesValue(arg) {
  try {
    const str = Buffer.from(arg, 'base64').toString('utf-8');
    const parsed = JSON.parse(str);
    return parsed.profileId || null;
  } catch {
    return null;
  }
}
module.exports = { dashed, formatUUID, extractUUIDFromTexturesValue };
