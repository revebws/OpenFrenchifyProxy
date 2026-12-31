const fs = require('fs');
const path = require('path');
const allCommands = [
  '.f overlay',
  '.n mode',
  '.nick',
  '.f autogl',
  '.f glmessage',
  '.c save',
  '.c load',
  '.c list',
  '.c delete',
  '.o check',
  '.f sound',
  '.f nick',
  '.f chunk',
  '.o mode',
  '.f autowho',
  '.f settings',
  '.f ping',
  '.f nametag',
  '.f hkey',
  '.f wskey',
  '.f skey',
  '.rj',
  '.f mini',
  '.f help',
  '.f noslow',
  '.f who',
  '.f scaffold',
  '.f legitscaff',
  '.f autoblock',
  '.f blacklist',
  '.f debug',
  '.f fresh',
  '.f qb',
  '.f items',
  '.o stars',
  '.o fkdr',
  '.f partytracker',
  '.f _showsection',
  '.f chatcleaner',
  '.f nd',
  '.f ndkey',
  '.f hitbox',
  '.n keyword',
];
function checkCommandSafety(arg, arg2) {
  const clean = arg.trim().toLowerCase();
  if (!clean.startsWith('.')) {
    return true;
  }
  const any = allCommands.some((arg) => clean === arg || clean.startsWith(arg + ' '));
  if (any) {
    return true;
  }
  arg2.write('chat', {
    message: JSON.stringify({ text: `§7[§1Fre§fnch§cify§7] §c${arg} §7is not a command, try §a.f help.` }),
    position: 0,
  });
  return false;
}
function toggleFeature(value, value2 = 'global') {
  const parts = value.split('.');
  let featureToggles2 = featureToggles;
  for (let value3 = 0; value3 < parts.length - 1; value3++) {
    if (featureToggles2[parts[value3]] === undefined) {
      console.warn(`[Toggle] Invalid path: ${value}`);
      return;
    }
    featureToggles2 = featureToggles2[parts[value3]];
  }
  const value4 = parts[parts.length - 1];
  if (featureToggles2[value4] === undefined) {
    console.warn(`[Toggle] Invalid key: ${value4}`);
    return;
  }
  if (typeof featureToggles2[value4] === 'object') {
    if (value2 in featureToggles2[value4]) {
      featureToggles2[value4][value2] = !featureToggles2[value4][value2];
    } else {
      console.warn(`[Toggle] '${value2}' not found in ${value}`);
    }
  } else if (typeof featureToggles2[value4] === 'boolean') {
    featureToggles2[value4] = !featureToggles2[value4];
  }
}
function saveConfig(arg, arg2) {
  try {
    fs.writeFileSync(arg2, JSON.stringify(arg, null, 2), 'utf-8');
  } catch (err) {
    console.error(`[ERROR] Unable to write to config.json: ${err.message}`);
  }
}
function setOverlayMode(mode, arg, arg2) {
  const value = ['tab', 'chat', 'all', 'off'];
  if (!value.includes(mode)) {
    return false;
  }
  arg.overlay = { mode };
  saveConfig(arg, arg2);
  return true;
}
function getOverlayMode(arg) {
  return arg.overlay?.mode ?? 'off';
}
function isOverlayTab(arg) {
  const overlayMode = getOverlayMode(arg);
  return overlayMode === 'tab' || overlayMode === 'all';
}
function isOverlayChat(arg) {
  const overlayMode = getOverlayMode(arg);
  return overlayMode === 'chat' || overlayMode === 'all';
}
function isOverlayEnabled(arg) {
  return getOverlayMode(arg) !== 'off';
}
function saveConfigToFile(arg, arg2, arg3) {
  try {
    const dirnameResult = path.dirname(arg2);
    const joined = path.join(dirnameResult, 'config');
    if (!fs.existsSync(joined)) {
      fs.mkdirSync(joined, { recursive: true });
    }
    const value = `${arg3}.json`;
    const joined2 = path.join(joined, value);
    fs.writeFileSync(joined2, JSON.stringify(arg, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error(`[ERROR] Unable to save config: ${err.message}`);
    return false;
  }
}
function loadConfigFromFile(arg, arg2) {
  try {
    const dirnameResult = path.dirname(arg);
    const joined = path.join(dirnameResult, 'config');
    const joined2 = path.join(joined, `${arg2}.json`);
    if (!fs.existsSync(joined2)) {
      return null;
    }
    const fileSync = fs.readFileSync(joined2, 'utf-8');
    return JSON.parse(fileSync);
  } catch (err) {
    console.error(`[ERROR] Unable to load config: ${err.message}`);
    return null;
  }
}
function deleteConfigFile(arg, arg2) {
  try {
    const dirnameResult = path.dirname(arg);
    const joined = path.join(dirnameResult, 'config');
    const joined2 = path.join(joined, `${arg2}.json`);
    if (!fs.existsSync(joined2)) {
      return false;
    }
    fs.unlinkSync(joined2);
    return true;
  } catch (err) {
    console.error(`[ERROR] Unable to delete config: ${err.message}`);
    return false;
  }
}
function listConfigFiles(arg) {
  try {
    const dirnameResult = path.dirname(arg);
    const joined = path.join(dirnameResult, 'config');
    if (!fs.existsSync(joined)) {
      return [];
    }
    const readdirSyncResult = fs.readdirSync(joined);
    return readdirSyncResult.filter((arg) => arg.endsWith('.json')).map((arg) => arg.replace('.json', ''));
  } catch (err) {
    console.error(`[ERROR] Unable to list configs: ${err.message}`);
    return [];
  }
}
module.exports = {
  allCommands,
  checkCommandSafety,
  toggleFeature,
  saveConfig,
  setOverlayMode,
  getOverlayMode,
  isOverlayTab,
  isOverlayChat,
  isOverlayEnabled,
  saveConfigToFile,
  loadConfigFromFile,
  deleteConfigFile,
  listConfigFiles,
};
