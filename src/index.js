const fs = require('fs');
const path = require('path');
const mc = require('minecraft-protocol');
const fetch = require('node-fetch');
const https2 = require('https');
require('./proxy/lifecycle');
const {
  color: color2,
  getFkdrColor,
  getKdrColor,
  getWlrColor,
  getDuelKdrColor,
  getDuelWlrColor,
  getDuelWinsColor,
  getPrestigeColor,
  getPingColor,
  getColorFromTeamColor,
} = require('./utils/colors');
const { dashed, formatUUID, extractUUIDFromTexturesValue } = require('./utils/uuid');
const { safeString, expToStars } = require('./utils/format');
const { uuidToName, nameToUuid } = require('./api/mojang');
const createHypixelClient = require('./api/hypixel').createHypixelClient;
const createWinstreakClient = require('./api/winstreak').createWinstreakClient;
const createSeraphClient = require('./api/seraph').createSeraphClient;
const createAuroraClient = require('./api/aurora').createAuroraClient;
const {
  LEGACY_TO_JSON,
  getNameJson,
  getPrestigeJson,
  getPingJson,
  getFkdrJson,
  getBwdScoreColor,
  mcCodeToJsonColor,
} = require('./overlay/formatting');
const { sendStyledToggle, sendStyledInfo, sendStyledError, setApiKey } = require('./utils/messages');
const { TAG_RENDER_CONFIG, MC_COLOR_CODE, FLAG_COLORS } = require('./utils/constants');
const { handleJoinLine, handleQuitLine } = require('./utils/partyTracker');
const {
  allCommands,
  checkCommandSafety,
  toggleFeature,
  saveConfig: saveConfigBase,
  setOverlayMode: setOverlayModeBase,
  getOverlayMode: getOverlayModeBase,
  isOverlayTab: isOverlayTabBase,
  isOverlayChat: isOverlayChatBase,
  isOverlayEnabled: isOverlayEnabledBase,
  saveConfigToFile: saveConfigToFileBase,
  loadConfigFromFile: loadConfigFromFileBase,
  deleteConfigFile: deleteConfigFileBase,
  listConfigFiles: listConfigFilesBase,
} = require('./utils/config');
const saveConfig = () => saveConfigBase(config, configPath);
const setOverlayMode = (arg) => setOverlayModeBase(arg, config, configPath);
const getOverlayMode = () => getOverlayModeBase(config);
const isOverlayTab = () => isOverlayTabBase(config);
const isOverlayChat = () => isOverlayChatBase(config);
const isOverlayEnabled = () => isOverlayEnabledBase(config);
const saveConfigToFile = (arg) => saveConfigToFileBase(config, configPath, arg);
const loadConfigFromFile = (arg) => loadConfigFromFileBase(configPath, arg);
const deleteConfigFile = (arg) => deleteConfigFileBase(configPath, arg);
const listConfigFiles = () => listConfigFilesBase(configPath);
const {
  handlePacketFactory,
  getPlayerColorFromUUID,
  getPlayerColorFromEntityData,
  ensureEntityData,
  playerTeamColors,
} = require('./checks');
const handlePacket = handlePacketFactory({
  getFlagHackerEnabled: () => flagHackerEnabled,
  getNoSlowEnabled: () => noSlowEnabled,
  getScaffoldEnabled: () => scaffoldEnabled,
  getLegitScaffEnabled: () => legitScaffEnabled,
});
const teamColorCache = new Map();
let mapDetected = false;
const hypixelStatsCache = new Map();
const HYPIXEL_CACHE_DURATION = 3600000;
function getCachedHypixelStats(arg) {
  const entry = hypixelStatsCache.get(arg);
  if (entry && Date.now() - entry.timestamp < HYPIXEL_CACHE_DURATION) {
    return entry.data;
  }
  return null;
}
function setCachedHypixelStats(arg, data) {
  hypixelStatsCache.set(arg, { data, timestamp: Date.now() });
}
const tabUpdateQueue = new Set();
let tabUpdateTimer = null;
function scheduleTabUpdate(arg, localClient) {
  tabUpdateQueue.add(arg);
  if (!tabUpdateTimer) {
    tabUpdateTimer = setTimeout(() => {
      const sliced = [...tabUpdateQueue].slice(0, 10);
      tabUpdateQueue.clear();
      tabUpdateTimer = null;
      sliced.forEach((arg) => {
        updateTab(arg, localClient).catch((arg) => {});
      });
    }, 150);
  }
}
const configPath = path.join(process.cwd(), 'config.json');
let value;
try {
  value = fs.readFileSync(configPath, 'utf-8');
} catch (e) {
  console.error(`Error reading config.json file: ${e.message}`);
  process.exit(1);
}
let config;
try {
  config = JSON.parse(value);
} catch (e) {
  console.error(`config.json malformed: ${e.message}`);
  process.exit(1);
}
const TabPlayers = new Set();
let collectingTab = false;
const value2 = 0;
const CACHE_DURATION_MS = 600000;
const statsCache = new Map();
const seenKeys = new Map();
const value3 = 500;
const value4 = new Map();
const playerColors = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [value, value2] of statsCache.entries()) {
    if (value2.timestamp && now - value2.timestamp > CACHE_DURATION_MS) {
      statsCache.delete(value);
    }
  }
  for (const [value3, value4] of seenKeys.entries()) {
    if (now - value4 > CACHE_DURATION_MS) {
      seenKeys.delete(value3);
    }
  }
  for (const [value5, value6] of hypixelStatsCache.entries()) {
    if (now - value6.timestamp > HYPIXEL_CACHE_DURATION) {
      hypixelStatsCache.delete(value5);
    }
  }
}, CACHE_DURATION_MS);
let collectingTeams = false;
let swMini = false;
const value5 = 0;
const value6 = 0;
const value7 = null;
const value8 = null;
let teamLines = [];
let friendNick = config.friendNick ?? null;
const playerStyles = {};
const teamsCache = {};
const value9 = new Map();
const playerPings = new Map();
const featureToggles = config.featureToggles ?? {
  ping: { global: true, nametag: true },
  seraph: { global: true, nametag: true },
  flags: { global: true, nametag: true },
};
const playerSeraphTags = new Map();
const playerFlagTags = new Map();
const skinToUUIDMap = new Map();
let KNOWN_NICK_SKINS;
try {
  const joined = path.join(process.cwd(), 'config', 'known-nicks.json');
  const parsed = JSON.parse(fs.readFileSync(joined, 'utf-8'));
  KNOWN_NICK_SKINS = new Set(parsed);
} catch (e) {
  console.warn(`[Warning] Could not load known-nicks.json: ${e.message}`);
  KNOWN_NICK_SKINS = new Set();
}
let overlayConfig = config.overlay ?? { mode: 'off' };
let minStars = config.minStars ?? 100;
let minFkdr = config.minFkdr ?? 1.5;
let partyTrackerEnabled = config.partyTrackerEnabled ?? true;
let soundEnabled = config.enableFlagSounds ?? true;
let autoWhoEnabled = config.autoWhoEnabled ?? true;
let autoglEnabled = config.autoglEnabled ?? true;
let OverlayEnabled = config.OverlayEnabled ?? false;
let flagHackerEnabled = config.flagHackerEnabled ?? true;
let noSlowEnabled = config.noSlowEnabled ?? true;
let scaffoldEnabled = config.scaffoldEnabled ?? true;
let legitScaffEnabled = config.legitScaffEnabled ?? true;
let nukerEnabled = config.nukerEnabled ?? true;
let hypixelApiKey = config.hypixelApiKey ?? '';
let seraphApiKey = config.seraphApiKey ?? '';
let winstreakKey = config.winstreakKey ?? '';
let auroraApiKey = config.auroraApiKey ?? '';
let currentWindowId = null;
let blacklistEnabled = config.blacklistEnabled ?? true;
let freshEnabled = config.freshEnabled ?? false;
let numberDenickerEnabled = config.numberDenickerEnabled ?? true;
let lastNick = '';
let nickMode = config.nickMode ?? 'All';
let nickKeywords = config.nickKeywords ?? [];
let debugEnabled = config.debugEnabled ?? false;
let chatCleanerEnabled = config.chatCleanerEnabled ?? false;
const CHAT_CLEANER_PATTERNS = [
  /Tokens just earned DOUBLED as\s*a\s*Guild\s*Level Reward!/,
  /\+\d+ Bed Wars XP \(.*\)/,
  /\+\d+ Slumber Tickets! \(.*\)/,
  /Contents of .+'s Ender Chest have been dropped into their fountain\./,
  /You are now carrying\s*x\d+ Comfy Pillows?, bring it back to your (shop keeper|base)!/,
  /If you get disconnected use \/rejoin to join back in the game\./,
  /You cannot return items to another team's Shopkeeper!/,
  /You deposited x\d+ .+ into your Ender Chest!/,
  /Deposited\s*x\d+\s*.+\s*into\s*(Ender Chest|Team Chest)!\s*\(\d+\s*Total\)/,
  /You don't have enough .+! Need \d+ more!/,
  /You can't place blocks here!/,
  /You can't break blocks here!/,
  /You attacked someone and lost your invincibility!/,
  /You died while carrying\s*x\d+ Comfy Pillows?!/,
  /YOU GOT LUCKY!/,
  /You will receive DOUBLE EXP this game!/,
  /SUCCESS!\s*You\s*brought\s*back\s*a\s*Comfy\s*Pillow!/,
  /\+\d+\s*Comfy\s*Pillows?\s*collected!\s*\(\d+\)/,
  /You cannot carry any more Comfy Pillows!/,
  /Shift Click on an item in the rest of the shop to fill it!/,
  /This is an empty Quick Buy slot!/,
  /Cross-teaming is not allowed! Report cross-teamers using \/report\./,
  /You've already purchased this item!/,
  /You tipped .+ in .+!/,
  /You were tipped by \d+ players? in the last minute!/,
];
globalThis.isMiniMode = false;
globalThis.isInGame = false;
let awaitingBanRemoval = false;
const log = {
  debug: (...value) => debugEnabled && console.log('[DEBUG]', ...value),
  info: (...value) => console.log('[INFO]', ...value),
  warn: (...value) => console.warn('[WARN]', ...value),
  error: (...value) => console.error('[ERROR]', ...value),
};
let preQueue = false;
const getHypixelPlayerData = (...value) => createHypixelClient(hypixelApiKey)(...value);
const fetchWinstreakPing = (...value) => createWinstreakClient(winstreakKey)(...value);
const fetchSeraphData = (...value) => createSeraphClient(seraphApiKey)(...value);
const queryAuroraLookup = (...value) => createAuroraClient(() => auroraApiKey)(...value);
const numberDenickerState = new Map();
let numberDenickerGameStarted = false;
const tabPlayers = new Set();
global.getOwnTeamInfo = getOwnTeamInfo;
global.setPlayerFlagTag = setPlayerFlagTag;
function getOwnTeamInfo() {
  return { friendNick, teamsCache, playerColors };
}
function setPlayerFlagTag(arg, colorCode) {
  playerFlagTags.set(arg, { tagText: '⚠', colorCode });
}
const uuidNameCache = {};
const tabCache = {};
global.tabCache = tabCache;
global.updateTab = updateTab;
async function updateTab(username, arg) {
  if (!isOverlayTab()) {
    return;
  }
  if (!globalThis.isInGame) {
    return;
  }
  const value = tabCache[username];
  if (!value) {
    return;
  }
  if (!value.nicked && !value.hypixelTabJson && !value.starsHypixelTabJson) {
    return;
  }
  let uuid = value.uuid;
  if (!uuid && !value.nicked) {
    try {
      uuid = await nameToUuid(username);
      value.uuid = uuid;
    } catch (e) {
      console.warn(`[TAB][UUID FETCH FAIL] ${username}`, e);
      return;
    }
  }
  if (value.nicked && !uuid) {
    return;
  }
  const uuid2 = dashed(uuid);
  if (!uuid2) {
    log.warn(`[TAB] Invalid UUID for ${username}`);
    return;
  }
  const tabDisplay = buildTabDisplay({ username, seraph: value.seraph, ping: value.ping });
  try {
    arg.write('player_info', {
      action: 'update_display_name',
      data: [{ uuid: uuid2, displayName: JSON.stringify(tabDisplay) }],
    });
  } catch (err) {
    console.error('[TAB] Error sending TAB for ' + username, err);
  }
}
async function processOnlineMessage(value, localClient, forceDisplay = false) {
  if (friendNick && !value.includes(friendNick)) {
    playerColors.delete(friendNick);
  }
  const entry = playerColors.get(localClient.username);
  for (const username of value) {
    const value2 = config.overlayMode?.toLowerCase() ?? 'bedwars';
    const playerColor = playerColors.get(username);
    if (friendNick) {
      const value3 = username === friendNick;
      if (value3) {
        tabCache[username] = { ...(tabCache[username] || {}), nicked: true, isFriend: true };
        updateTab(username, localClient);
      }
      const entry2 = playerColors.get(friendNick);
    }
    const username2 = username === localClient.username;
    const value4 = friendNick && username === friendNick;
    const value5 = friendNick ? playerColors.get(friendNick) : undefined;
    const value6 = value2 === 'bedwars' && ((entry && playerColor === entry) || (value5 && playerColor === value5));
    const value7 = (value2 === 'duel' || value2 === 'skywars' || value2 === 'bedwarsduels') && (username2 || value4);
    const shouldHideChat = !forceDisplay && isOverlayChat() && (value6 || value7);
    (async () => {
      try {
        if (!blacklistEnabled) {
          return;
        }
        const nameToUuidResult = await nameToUuid(username);
        if (!nameToUuidResult) {
          return;
        }
        let value;
        try {
          value = await fetchSeraphData(nameToUuidResult);
        } catch (e) {
          console.warn(`[Blacklist] Seraph API error for ${username}`);
          return;
        }
        if (!value || !value.success || !value.data?.blacklist?.tagged) {
          return;
        }
        const blacklist = value.data.blacklist;
        const value2 = blacklist.report_type || 'Blacklisted';
        const text = value2.replace(/_/g, ' ').replace(/\b\w/g, (arg) => arg.toUpperCase());
        const value3 = TAG_RENDER_CONFIG[text] || { color: 'red', text };
        const tagText = value3.text;
        const jsonColor = value3.color;
        const colorCode = MC_COLOR_CODE[jsonColor] || '§c';
        const value4 = blacklist.timestamp ? Math.floor((Date.now() - blacklist.timestamp) / 86400000) : '?';
        const value5 = blacklist.reason || text;
        tabCache[username] = { ...(tabCache[username] || {}), seraph: { tagText, jsonColor, colorCode } };
        playerSeraphTags.set(username, { tagText, colorCode });
        updateTab(username, localClient);
        if (!shouldHideChat) {
          const value6 = playerColor || '§f';
          const value7 = {
            text: '',
            extra: [
              { text: '§7[§1Fre§fnch§cify§7] ' },
              { text: `${value6}${username} ` },
              { text: '[', color: 'gray' },
              { text: tagText, color: jsonColor },
              { text: ']', color: 'gray' },
            ],
            hoverEvent: {
              action: 'show_text',
              value: blacklist.tooltip || `${colorCode}${text}§r\n${value5}\n§7- ${value4} days ago`,
            },
          };
          localClient.write('chat', { message: JSON.stringify(value7), position: 0 });
        } else {
        }
      } catch (err) {
        console.warn(`[Blacklist] Error Seraph for ${username} : ${err.message}`);
      }
    })();
    (async () => {
      try {
        let cachedHypixelStats = getCachedHypixelStats(username);
        if (!cachedHypixelStats) {
          cachedHypixelStats = await getHypixelPlayerData(username);
          if (cachedHypixelStats) {
            setCachedHypixelStats(username, cachedHypixelStats);
          }
        }
        if (cachedHypixelStats) {
          const value = cachedHypixelStats?.player?.stats?.Bedwars || {};
          const value2 = value.final_kills_bedwars || 0;
          const value3 = value.final_deaths_bedwars || 0;
          const value4 = value3 === 0 ? value2 : value2 / value3;
          const value5 = cachedHypixelStats?.player?.achievements?.bedwars_level || 0;
          handleHypixelData(cachedHypixelStats, username, localClient, forceDisplay, null, shouldHideChat);
        }
      } catch (err) {
        console.warn(`[Overlay] Error Hypixel for ${username} :`, err);
      }
    })();
    (async () => {
      try {
        const uuid = await nameToUuid(username);
        if (!uuid) {
          return;
        }
        const ping = await fetchWinstreakPing(uuid);
        if (ping === null || ping === undefined) {
          return;
        }
        tabCache[username] = { ...(tabCache[username] || {}), uuid, ping };
        playerPings.set(username, ping);
        updateTab(username, localClient);
        const team = playerStyles[username];
        if (team && teamsCache[team]) {
          let suffix = teamsCache[team].suffix || '';
          const prefix = teamsCache[team].prefix || '';
          let value = '';
          if (featureToggles.seraph.nametag && playerSeraphTags.has(username)) {
            const { tagText, colorCode } = playerSeraphTags.get(username);
            value = ` §7[${colorCode}${tagText}§7]`;
          } else if (featureToggles.ping.nametag) {
            value = ` §7[${getPingColor(ping)}${ping}§7]`;
          }
          const value2 = suffix + value;
          if (value2.length <= 16) {
            suffix = value2;
          }
          const value3 = {
            team,
            mode: 2,
            name: team,
            prefix,
            suffix,
            friendlyFire: 3,
            nameTagVisibility: 'always',
            color: 0,
          };
          localClient.write('scoreboard_team', value3);
        } else {
        }
      } catch (err) {
        if (err.message.includes('UUID fetch failed')) {
          return;
        }
        console.warn(`[Ping] ❌ Error for ${username}:`, err);
      }
    })();
  }
}
function buildTabDisplay({ username, stars, fkdr, seraph, ping }) {
  const value = tabCache[username];
  let value2;
  if (value?.hypixelTabJson) {
    value2 = value.hypixelTabJson;
  } else {
    value2 = getFkdrJson(fkdr ?? 0);
  }
  const flagged = value?.flagged;
  const color = FLAG_COLORS[value?.flagType] || 'yellow';
  if (value?.nicked) {
    const nameJson = getNameJson(username, playerColors);
    return {
      text: '',
      italic: false,
      extra: [
        { text: '[NICKED] ', color: 'red' },
        nameJson,
        flagged ? { text: ' ⚠', color, bold: true } : { text: '' },
      ],
    };
  }
  if (value?.realName && value?.realStats) {
    const nameJson2 = getNameJson(username, playerColors);
    return {
      text: '',
      italic: false,
      extra: [
        { text: '[NICKED] ', color: 'red' },
        nameJson2,
        flagged ? { text: ' ⚠', color, bold: true } : { text: '' },
      ],
    };
  }
  const prestigeJson = getPrestigeJson(stars ?? 0);
  const fkdrJson = getFkdrJson(fkdr ?? 0);
  const pingJson = getPingJson(ping);
  const nameJson3 = getNameJson(username, playerColors);
  return {
    text: '',
    italic: false,
    extra: [
      seraph
        ? {
            color: 'gray',
            text: '[',
            extra: [
              { color: seraph.jsonColor || 'gray', text: seraph.tagText },
              { color: 'gray', text: '] ' },
            ],
          }
        : { color: 'gray', text: '' },
      value?.starHypixelTabJson || value?.starsHypixelTabJson || { text: ' ' },
      { color: 'gray', text: '' },
      nameJson3,
      { color: 'gray', text: ' |' },
      value2,
      { color: 'gray', text: ' ' },
      { color: 'gray', text: '[', extra: [pingJson, { color: 'gray', text: ']' }] },
      flagged ? { text: ' ⚠', color, bold: true } : { text: '' },
    ],
  };
}
async function handleHypixelData(value, username, value2, value3 = false, value4 = null, value5 = false) {
  const value6 = !isOverlayChat(config) && globalThis.isInGame === true;
  const hypixelColor = playerColors.get(username) || '§f';
  const value7 = { hypixelText: '', hypixelColor, mode: '' };
  if (!value.player) {
    const text = `§7[§1Fre§fnch§cify§7] ${hypixelColor}${username} §7is §cnicked`;
    try {
      const found = [...skinToUUIDMap.entries()].find(([, value]) => value.name === username);
      if (found) {
        const [value8, value9] = found;
        if (KNOWN_NICK_SKINS.has(value8)) {
          if (!value5) {
            if (!value6) {
              value2.write('chat', { message: JSON.stringify({ text }), position: 0 });
            } else {
            }
          } else {
          }
          tabCache[username] = { ...(tabCache[username] || {}), nicked: true, realName: null, realStats: null };
          updateTab(username, value2);
          return;
        }
        const value10 = value9.base64 || '';
        const uUIDFromTexturesValue = extractUUIDFromTexturesValue(value10);
        if (uUIDFromTexturesValue) {
          const uUID = formatUUID(uUIDFromTexturesValue);
          try {
            const res = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${uUID}`);
            const data = await res.json();
            if (data?.name && data.name !== username) {
              const realName = data.name;
              try {
                const res2 = await fetch(`https://api.hypixel.net/v2/player?key=${hypixelApiKey}&name=${realName}`);
                const realStats = await res2.json();
                if (realStats?.player) {
                  await sendDenickStats(value2, username, realName, realStats, hypixelColor);
                  tabCache[username] = { ...(tabCache[username] || {}), nicked: true, realName, realStats };
                  updateTab(username, value2);
                } else {
                  tabCache[username] = { ...(tabCache[username] || {}), nicked: true, realName: null, realStats: null };
                  updateTab(username, value2);
                }
                return;
              } catch (err) {
                console.warn(`[Hypixel] Error fetching stats for ${realName}:`, err.message);
              }
            } else {
            }
          } catch (err) {
            console.warn(`[Mojang] Error getting UUID for ${username}:`, err.message);
          }
        } else {
        }
      } else {
      }
    } catch (err) {
      console.warn(`[Nick] Error processing nicked player ${username}:`, err.message);
    }
    if (!value5) {
      if (!value6) {
        value2.write('chat', { message: JSON.stringify({ text }), position: 0 });
      } else {
      }
    } else {
    }
    tabCache[username] = { ...(tabCache[username] || {}), nicked: true, realName: null, realStats: null };
    updateTab(username, value2);
    return;
  }
  try {
    const value11 = value.player.stats || {};
    const value12 = config.overlayGamemode?.toLowerCase() ?? 'bedwars';
    let text2 = null;
    if (value12 === 'duel' && value11.Duels) {
      const Duels2 = value11.Duels;
      const value13 = Duels2.wins || 0;
      const value14 = Duels2.losses || 1;
      const value15 = Duels2.deaths || 1;
      const toFixedResult = (value13 / Math.max(value14, 1)).toFixed(value13 / value14 < 10 ? 2 : 1);
      const toFixedResult2 = (value13 / Math.max(value15, 1)).toFixed(value13 / value15 < 10 ? 2 : 1);
      value7.hypixelText = `Wins: ${value13} WLR: ${toFixedResult} KDR: ${toFixedResult2}`;
      const duelWinsColor = getDuelWinsColor(value13);
      const duelWlrColor = getDuelWlrColor(toFixedResult);
      const duelKdrColor = getDuelKdrColor(toFixedResult2);
      tabCache[username] = {
        ...(tabCache[username] || {}),
        starsHypixelTabJson: { text: '', extra: [{ text: '', color: '§f' }] },
        hypixelTabJson: {
          text: '',
          extra: [
            { text: ' Wins: ', color: 'gray' },
            { text: String(value13), color: mcCodeToJsonColor(duelWinsColor) },
            { text: ' WLR: ', color: 'gray' },
            { text: String(toFixedResult), color: mcCodeToJsonColor(duelWlrColor) },
            { text: ' KDR: ', color: 'gray' },
            { text: String(toFixedResult2), color: mcCodeToJsonColor(duelKdrColor) },
          ],
        },
      };
      updateTab(username, value2);
      text2 = `§7[§1Fre§fnch§cify§7] §f${username} §7- Wins: ${getDuelWinsColor(value13)}${value13} §7WLR: ${getDuelWlrColor(toFixedResult)}${toFixedResult} §7KDR: ${getDuelKdrColor(toFixedResult2)}${toFixedResult2}`;
    } else if (value12 === 'skywars' && value11.SkyWars) {
      const SkyWars = value11.SkyWars;
      const value16 = value.player.achievements?.skywars_you_re_a_star || 0;
      const value17 = SkyWars.levelFormattedWithBrackets?.trim() || `§b[${value16}]§r`;
      const value18 = SkyWars.kills || 0;
      const value19 = SkyWars.deaths || 1;
      const value20 = SkyWars.wins || 0;
      const value21 = SkyWars.losses || 1;
      const text3 = (value18 / Math.max(value19, 1)).toFixed(2);
      const text4 = (value20 / Math.max(value21, 1)).toFixed(2);
      value7.hypixelText = `${value17.replace(/§./g, '')} - KDR: ${text3} WLR: ${text4}`;
      const kdrColor = getKdrColor(text3);
      const wlrColor = getWlrColor(text4);
      const sliced = value17.slice(0, 2);
      const text5 = value17.replace(/§./g, '');
      const color = mcCodeToJsonColor(sliced);
      tabCache[username] = {
        ...(tabCache[username] || {}),
        starHypixelTabJson: {
          text: '',
          extra: [
            { text: text5, color },
            { text: ' ', color: 'gray' },
          ],
        },
        hypixelTabJson: {
          text: '',
          extra: [
            { text: ' KDR: ', color: 'gray' },
            { text: text3, color: mcCodeToJsonColor(kdrColor) },
            { text: ' WLR: ', color: 'gray' },
            { text: text4, color: mcCodeToJsonColor(wlrColor) },
          ],
        },
      };
      updateTab(username, value2);
      if (parseFloat(text3) >= 1.5 || value3) {
        text2 = `§7[§1Fre§fnch§cify§7] ${value17} §f${username} §7- KDR: ${getKdrColor(text3)}${text3} §7WLR: ${getWlrColor(text4)}${text4}`;
      }
    } else if (value12 === 'bedwars' && value11.Bedwars) {
      const Bedwars = value11.Bedwars;
      const value22 = Bedwars.Experience || 0;
      const expToStarsResult = expToStars(value22);
      const value23 = Bedwars.final_kills_bedwars || 0;
      const value24 = Bedwars.final_deaths_bedwars ?? 0;
      const value25 = value24 || 1;
      const text6 = (value23 / value25).toFixed(value23 / value25 < 10 ? 2 : 1);
      value7.hypixelColor = getPrestigeColor(expToStarsResult);
      value7.hypixelText = `${expToStarsResult}⭐ - FKDR: ${text6}`;
      const prestigeColor = getPrestigeColor(expToStarsResult);
      const sliced2 = prestigeColor.slice(0, 2);
      const text7 = prestigeColor.slice(2);
      const color2 = mcCodeToJsonColor(sliced2);
      const fkdrColor = getFkdrColor(text6);
      const color3 = mcCodeToJsonColor(fkdrColor);
      tabCache[username] = {
        ...(tabCache[username] || {}),
        starsHypixelTabJson: {
          text: '',
          extra: [
            { text: text7, color: color2 },
            { text: ' ', color: 'gray' },
          ],
        },
        hypixelTabJson: {
          text: '',
          extra: [
            { text: ' ', color: 'gray' },
            { text: text6, color: color3 },
            { text: ' FKDR', color: 'gray' },
          ],
        },
      };
      updateTab(username, value2);
      if (freshEnabled && value24 === 0) {
        value2.write('chat', {
          message: JSON.stringify({
            text: '',
            extra: [
              { text: '§7[§1Fre§fnch§cify§7] ' },
              { text: `${hypixelColor}${username} ` },
              { text: 'is ', color: 'gray' },
              { text: 'fresh', color: 'light_purple' },
            ],
          }),
          position: 0,
        });
        return;
      }
      if (expToStarsResult >= config.minStars || value23 / value25 >= config.minFkdr || value3) {
        text2 = `§7[§1Fre§fnch§cify§7] ${getPrestigeColor(expToStarsResult)} ${hypixelColor}${username} §7- ${getFkdrColor(text6)} §7FKDR`;
      }
    } else if (value12 === 'bedwarsduels') {
      try {
        const value26 = value11.Bedwars || {};
        const value27 = value11.Duels || {};
        const value28 = value26.Experience || 0;
        const floored = Math.floor(expToStars(value28));
        const value29 = value26.final_kills_bedwars || 0;
        const value30 = value26.final_deaths_bedwars || 1;
        const max = value29 / Math.max(value30, 1);
        const value31 = value27.wins || 0;
        const value32 = value27.losses || 1;
        const max2 = value31 / Math.max(value32, 1);
        const value33 = value27.kills || 0;
        const value34 = value27.deaths || 1;
        const max3 = value33 / Math.max(value34, 1);
        const value35 = value27.wins_bedwars || 0;
        const value36 = value27.losses_bedwars || 1;
        const max4 = value35 / Math.max(value36, 1);
        let cbrtResult = Math.cbrt(max2 * max3 * max);
        cbrtResult = Math.pow(cbrtResult, 0.6);
        let sqrtResult = Math.sqrt(value31 * floored);
        sqrtResult = Math.pow(sqrtResult, 0.4);
        const value37 = cbrtResult * sqrtResult;
        value7.hypixelText = `BW-Duels: ${value37.toFixed(2)} WLR: ${max4.toFixed(2)}`;
        const bwdScoreColor = getBwdScoreColor(value37);
        const duelWlrColor2 = getDuelWlrColor(max4.toFixed(2));
        tabCache[username] = {
          ...(tabCache[username] || {}),
          starsHypixelTabJson: { text: '', extra: [{ text: '', color: '§f' }] },
          hypixelTabJson: {
            text: '',
            extra: [
              { text: ' Index: ', color: 'gray' },
              { text: value37.toFixed(2), color: mcCodeToJsonColor(bwdScoreColor) },
              { text: ' WLR: ', color: 'gray' },
              { text: max4.toFixed(2), color: mcCodeToJsonColor(duelWlrColor2) },
            ],
          },
        };
        updateTab(username, value2);
        if (!value5) {
          if (!value6) {
            value2.write('chat', {
              message: JSON.stringify({
                text: '',
                extra: [
                  { text: '§7[§1Fre§fnch§cify§7] ' },
                  { text: `${hypixelColor}${username} ` },
                  { text: `§7BW-Duels: ${bwdScoreColor} ` },
                  { text: `§7WLR: ${duelWlrColor2}${max4.toFixed(2)}` },
                ],
              }),
              position: 0,
            });
          } else {
          }
        } else {
        }
        return;
      } catch (err) {
        console.error(`[Overlay] BedwarsDuels error for ${username}:`, err);
      }
    }
    if (!value5) {
      if (text2 && !value6) {
        value2.write('chat', { message: JSON.stringify({ text: text2 }), position: 0 });
      } else if (!text2) {
      } else {
      }
    } else {
    }
    if (blacklistEnabled && value4 && value4.length > 0) {
      const value38 = value4[0];
      const text8 = value38.text;
      const color4 = value38.color || 'white';
      const value39 = value38.tooltip || 'Blacklisted';
      const value40 = value38.added_on
        ? Math.floor((Date.now() - new Date(value38.added_on).getTime()) / 86400000)
        : '?';
      const value41 = MC_COLOR_CODE[color4] || '§7';
      if (!value5) {
        if (!value6) {
          value2.write('chat', {
            message: JSON.stringify({
              text: '',
              extra: [
                { text: '§7[§1Fre§fnch§cify§7] ' },
                { text: `${hypixelColor}${username} ` },
                {
                  text: `[${text8}]`,
                  color: color4,
                  hoverEvent: {
                    action: 'show_text',
                    value: `${value41}${text8}§r\n${value39}\n§7- ${value40} days ago`,
                  },
                },
              ],
            }),
            position: 0,
          });
        } else {
        }
      } else {
      }
    }
  } catch (err) {
    console.error(`[Overlay] Error while processing ${username}:`, err);
  }
}
async function sendDenickStats(value, value2, value3, value4, value5, value6 = {}) {
  try {
    const value7 = config.overlayGamemode?.toLowerCase() ?? 'bedwars';
    const value8 = value6.suspected ? `${value3}?` : value3;
    let value9 = '';
    if (value7 === 'bedwars') {
      const value10 = value4.player?.stats?.Bedwars || {};
      const value11 = value10.Experience || 0;
      const floored = Math.floor(expToStars(value11));
      const value12 = value10.final_kills_bedwars || 0;
      const value13 = value10.final_deaths_bedwars || 1;
      const toFixedResult = (value12 / value13).toFixed(value12 / value13 < 10 ? 2 : 1);
      value9 = `${getPrestigeColor(floored)} §f${value8} §7- ${getFkdrColor(toFixedResult)} §7FKDR`;
    } else if (value7 === 'skywars') {
      const value14 = value4.player?.stats?.SkyWars || {};
      const value15 = value14.kills || 0;
      const value16 = value14.deaths || 1;
      const value17 = value14.wins || 0;
      const value18 = value14.losses || 1;
      const toFixedResult2 = (value15 / Math.max(value16, 1)).toFixed(2);
      const toFixedResult3 = (value17 / Math.max(value18, 1)).toFixed(2);
      value9 = `§f${value8} §7- ${getKdrColor(toFixedResult2)}${toFixedResult2} §7KDR - ${getWlrColor(toFixedResult3)}${toFixedResult3} §7WLR`;
    } else if (value7 === 'duel') {
      const value19 = value4.player?.stats?.Duels || {};
      const value20 = value19.wins || 0;
      const value21 = value19.losses || 1;
      const value22 = value19.kills || 0;
      const value23 = value19.deaths || 1;
      const toFixedResult4 = (value20 / Math.max(value21, 1)).toFixed(2);
      const toFixedResult5 = (value22 / Math.max(value23, 1)).toFixed(2);
      value9 = `§f${value8} §7- ${getDuelWinsColor(value20)}${value20} §7Wins - ${getDuelKdrColor(toFixedResult5)}${toFixedResult5} §7KDR - ${getDuelWlrColor(toFixedResult4)}${toFixedResult4} §7WLR`;
    } else if (value7 === 'bedwarsduels') {
      const value24 = value4.player?.stats?.Bedwars || {};
      const value25 = value4.player?.stats?.Duels || {};
      const floored2 = Math.floor(expToStars(value24.Experience || 0));
      const value26 = value24.final_kills_bedwars || 0;
      const value27 = value24.final_deaths_bedwars || 1;
      const toFixedResult6 = (value26 / value27).toFixed(2);
      const value28 = value25.wins || 0;
      const value29 = value25.losses || 1;
      const toFixedResult7 = (value28 / value29).toFixed(2);
      const value30 = value25.kills || 0;
      const value31 = value25.deaths || 1;
      const toFixedResult8 = (value30 / value31).toFixed(2);
      const value32 = value25.bedwars_duel_wins ?? value25.wins_bedwars ?? 0;
      const value33 = value25.bedwars_duel_losses ?? value25.losses_bedwars ?? 0;
      const toFixedResult9 = (value33 === 0 ? value32 : value32 / value33).toFixed(2);
      const powResult = Math.pow(
        Math.cbrt(Number(toFixedResult7) * Number(toFixedResult8) * Number(toFixedResult6)),
        0.6
      );
      const powResult2 = Math.pow(Math.sqrt(value28 * floored2), 0.4);
      const toFixedResult10 = (powResult * powResult2).toFixed(2);
      value9 = `§f${value8} §7- §7BW-Duels: ${getBwdScoreColor(toFixedResult10)} §7WLR: ${getDuelWlrColor(toFixedResult9)}${toFixedResult9}`;
    }
    const value34 = {
      text: '',
      extra: [
        { text: '§7[§1Fre§fnch§cify§7] ' },
        { text: `${value5}${value2} §7is §cnicked §7(§r${value9}` },
        { text: '§7)' },
      ],
    };
    value.write('chat', { message: JSON.stringify(value34), position: 0 });
  } catch (err) {
    console.error(`[Denick] Error sending stats for ${value3}:`, err);
  }
}
function getNumberDenickerConfig(arg) {
  return { range: config.numberDenicker?.[arg]?.range ?? 200, max: config.numberDenicker?.[arg]?.max ?? 5 };
}
function clearNumberDenickerState() {
  numberDenickerState.clear();
  numberDenickerGameStarted = false;
}
function normalizeChatLine(arg) {
  return arg.replace(/§[0-9a-fk-or]/gi, '').trim();
}
function isBedwarsStartMessage(arg) {
  const normalizeChatLineResult = normalizeChatLine(arg);
  const included = [
    'Protect your bed and destroy the enemy beds.',
    'You will respawn because you still have a bed!',
  ].includes(normalizeChatLineResult);
  return included;
}
function isNumberFinalsMessage(arg) {
  const normalizeChatLineResult = normalizeChatLine(arg);
  const match = normalizeChatLineResult.match(/^(\w+)was([\w-]+)'s final#([\d,]+)\.FINAL KILL!$/);
  if (!match) {
    return null;
  }
  const finalNumber = match[3].replace(/,/g, '');
  return { nickName: match[2], finalNumber };
}
function isNumberBedsMessage(arg) {
  const normalizeChatLineResult = normalizeChatLine(arg);
  const match = normalizeChatLineResult.match(/BED DESTRUCTION >.*?bed#([\d,]+)destroyed by([\w-]+)!/i);
  if (!match) {
    return null;
  }
  const bedNumber = match[1].replace(/,/g, '');
  const nickName = match[2];
  return { nickName, bedNumber };
}
function getNumberDenickerState(nickName) {
  const lower = nickName.toLowerCase();
  if (!numberDenickerState.has(lower)) {
    numberDenickerState.set(lower, {
      nickName,
      potentials: [],
      finalsDone: false,
      bedsDone: false,
      finalsPending: false,
      bedsPending: false,
      resolved: false,
    });
  }
  return numberDenickerState.get(lower);
}
function getUuidVersion(arg) {
  if (!arg || typeof arg !== 'string') {
    return null;
  }
  const lower = arg.replace(/-/g, '').toLowerCase();
  if (lower.length !== 32) {
    return null;
  }
  const int = Number.parseInt(lower[12], 16);
  return Number.isNaN(int) ? null : int;
}
async function shouldProcessNumberDenickerNick(arg) {
  const value = tabCache[arg];
  if (value?.realName || value?.realStats) {
    return false;
  }
  if (value?.nicked) {
    return true;
  }
  try {
    const nameToUuidResult = await nameToUuid(arg);
    const uuidVersion = getUuidVersion(nameToUuidResult);
    if (uuidVersion === 2) {
      return true;
    }
    if (uuidVersion === 4) {
      return false;
    }
    return false;
  } catch (err) {
    return false;
  }
}
async function processNumberDenicker(arg, arg2, arg3, arg4) {
  if (!numberDenickerEnabled || !auroraApiKey) {
    return;
  }
  if (!globalThis.isInGame && !numberDenickerGameStarted) {
    return;
  }
  if (!(await shouldProcessNumberDenickerNick(arg3))) {
    return;
  }
  const numberDenickerState = getNumberDenickerState(arg3);
  const value = arg2 === 'finals' ? 'finalsDone' : 'bedsDone';
  const value2 = arg2 === 'finals' ? 'finalsPending' : 'bedsPending';
  if (numberDenickerState.resolved || numberDenickerState[value] || numberDenickerState[value2]) {
    return;
  }
  numberDenickerState[value2] = true;
  try {
    try {
      const numberDenickerConfig = getNumberDenickerConfig(arg2);
      const auroraLookup = await queryAuroraLookup(arg2, arg4, numberDenickerConfig.range, numberDenickerConfig.max);
      if (!auroraLookup?.success || !Array.isArray(auroraLookup.data)) {
        return;
      }
      const matches = auroraLookup.data
        .filter((arg) => Number(arg.distance) <= 0)
        .map((arg) => arg.name)
        .filter(Boolean);
      numberDenickerState.potentials =
        numberDenickerState.potentials.length > 0
          ? numberDenickerState.potentials.filter((name) =>
              matches.some((arg) => arg.toLowerCase() === name.toLowerCase())
            )
          : matches;
      numberDenickerState[value] = true;
      if (
        !numberDenickerState.finalsDone ||
        !numberDenickerState.bedsDone ||
        numberDenickerState.potentials.length === 0
      ) {
        if (
          numberDenickerState.potentials.length > 0 &&
          (!numberDenickerState.finalsDone || !numberDenickerState.bedsDone)
        ) {
          try {
            const mapped = numberDenickerState.potentials.map(async (arg) => {
              const cachedHypixelStats = getCachedHypixelStats(arg);
              if (cachedHypixelStats) {
                return cachedHypixelStats;
              }
              const hypixelPlayerData = await getHypixelPlayerData(arg);
              if (hypixelPlayerData) {
                setCachedHypixelStats(arg, hypixelPlayerData);
              }
              return hypixelPlayerData;
            });
            const statsResults = await Promise.all(mapped);
            let hoverText = `§9${numberDenickerState.potentials.length} possible player${numberDenickerState.potentials.length > 1 ? 's' : ''}:\n`;
            const mode = config.overlayGamemode?.toLowerCase() ?? 'bedwars';
            numberDenickerState.potentials.forEach((arg, arg2) => {
              const value = statsResults[arg2];
              if (!value?.player) {
                hoverText += `\n§f${arg}\n§7No stats available`;
                return;
              }
              const value2 = value.player.displayname || arg;
              let value3 = '§7No supported stats';
              if (mode === 'bedwars') {
                const value4 = value.player.stats?.Bedwars || {};
                const value5 = value4.Experience || 0;
                const value6 =
                  value5 > 0 ? Math.floor(expToStars(value5)) : value.player.achievements?.bedwars_level || 0;
                const value7 = value4.final_kills_bedwars || 0;
                const value8 = value4.final_deaths_bedwars || 0;
                const value9 = value8 === 0 ? value7 : value7 / value8;
                const toFixedResult = value9.toFixed(2);
                value3 = `${getPrestigeColor(value6)} §7FKDR ${getFkdrColor(toFixedResult)}${toFixedResult}`;
              } else if (mode === 'skywars') {
                const value10 = value.player.stats?.SkyWars || {};
                const value11 = value10.kills || 0;
                const value12 = value10.deaths || 1;
                const value13 = value10.wins || 0;
                const value14 = value10.losses || 1;
                const toFixedResult2 = (value11 / Math.max(value12, 1)).toFixed(2);
                const toFixedResult3 = (value13 / Math.max(value14, 1)).toFixed(2);
                value3 = `§7KDR ${getKdrColor(toFixedResult2)}${toFixedResult2} §7| WLR ${getWlrColor(toFixedResult3)}${toFixedResult3}`;
              } else if (mode === 'duel') {
                const value15 = value.player.stats?.Duels || {};
                const value16 = value15.wins || 0;
                const value17 = value15.losses || 1;
                const value18 = value15.kills || 0;
                const value19 = value15.deaths || 1;
                const toFixedResult4 = (value16 / Math.max(value17, 1)).toFixed(2);
                const toFixedResult5 = (value18 / Math.max(value19, 1)).toFixed(2);
                value3 = `§7Wins ${getDuelWinsColor(value16)}${value16} §7| KDR ${getDuelKdrColor(toFixedResult5)}${toFixedResult5} §7| WLR ${getDuelWlrColor(toFixedResult4)}${toFixedResult4}`;
              } else if (mode === 'bedwarsduels') {
                const value20 = value.player.stats?.Bedwars || {};
                const value21 = value.player.stats?.Duels || {};
                const floored = Math.floor(expToStars(value20.Experience || 0));
                const value22 = value20.final_kills_bedwars || 0;
                const value23 = value20.final_deaths_bedwars || 1;
                const max = value22 / Math.max(value23, 1);
                const value24 = value21.wins || 0;
                const value25 = value21.losses || 1;
                const max2 = value24 / Math.max(value25, 1);
                const value26 = value21.kills || 0;
                const value27 = value21.deaths || 1;
                const max3 = value26 / Math.max(value27, 1);
                const value28 = value21.bedwars_duel_wins ?? value21.wins_bedwars ?? 0;
                const value29 = value21.bedwars_duel_losses ?? value21.losses_bedwars ?? 0;
                const value30 = value29 === 0 ? value28 : value28 / value29;
                const powResult = Math.pow(Math.cbrt(max2 * max3 * max), 0.6);
                const powResult2 = Math.pow(Math.sqrt(value24 * floored), 0.4);
                const value31 = powResult * powResult2;
                value3 = `§7BW-Duels ${getBwdScoreColor(value31)}${value31.toFixed(2)} §7| WLR ${getDuelWlrColor(value30.toFixed(2))}${value30.toFixed(2)}`;
              }
              hoverText += `\n§f${value2}\n${value3}`;
            });
            const value3 = playerColors.get(arg3) || '§f';
            const value4 = {
              text: '',
              extra: [
                { text: '§7[§1Fre§fnch§cify§7] ' },
                { text: `${value3}${arg3} `, hoverEvent: { action: 'show_text', value: hoverText } },
                {
                  text: `§7(${numberDenickerState.potentials.length} possible)`,
                  hoverEvent: { action: 'show_text', value: hoverText },
                },
              ],
            };
            arg.write('chat', { message: JSON.stringify(value4), position: 0 });
          } catch (err) {}
        }
        return;
      }
      const realName = numberDenickerState.potentials[0];
      const suspected = numberDenickerState.potentials.length > 1;
      const realStats = await getHypixelPlayerData(realName);
      if (!realStats?.player) {
        return;
      }
      const value5 = playerColors.get(arg3) || '§f';
      await sendDenickStats(arg, arg3, realName, realStats, value5, { suspected });
      tabCache[arg3] = { ...(tabCache[arg3] || {}), nicked: true, realName, realStats };
      numberDenickerState.resolved = true;
      updateTab(arg3, arg);
    } catch (err) {}
  } finally {
    numberDenickerState[value2] = false;
  }
}
function isNickAcceptable(nick) {
  if (!nick || nick.length < 3 || nick.length > 16) {
    return false;
  }
  const value = ['free', 'boo', 'moo', 'zoo', 'kawaii', 'bee', 'too', 'tree'];
  const lowerNick = nick.toLowerCase();
  if (value.some((arg) => lowerNick.includes(arg))) {
    return false;
  }
  const value2 = ['a', 'e', 'i', 'o', 'u'];
  const any = value2.some((arg) => nick.includes(arg.repeat(3)));
  const endsWithResult = nick.startsWith('_') || nick.endsWith('_');
  if (nickMode === 'OG') {
    return any;
  }
  if (nickMode === 'All') {
    return any || endsWithResult;
  }
  if (nickMode === 'KEYWORD') {
    if (!nickKeywords || nickKeywords.length === 0) {
      return false;
    }
    return nickKeywords.some((arg) => lowerNick.includes(arg.toLowerCase()));
  }
  return false;
}
function extractText(arg) {
  if (typeof arg === 'string') {
    return arg.trim();
  }
  if (arg.text !== undefined && arg.text !== null) {
    let trimmed = arg.text.trim();
    if (arg.extra && Array.isArray(arg.extra)) {
      const joined = arg.extra
        .map(extractText)
        .filter((arg) => arg.length > 0)
        .join('');
      trimmed += joined;
    }
    return trimmed;
  }
  if (Array.isArray(arg)) {
    return arg
      .map(extractText)
      .filter((arg) => arg.length > 0)
      .join('');
  }
  return '';
}
function sendFeedback(value, text, color = 'white') {
  const value2 = [
    '',
    { text: '[', color: 'gray' },
    { text: 'Fre', color: 'dark_blue' },
    { text: 'nch', color: 'white' },
    { text: 'ify', color: 'red' },
    { text: '] ', color: 'gray' },
    { text, color },
  ];
  value.write('chat', { message: JSON.stringify(value2), position: 0 });
  value.write('named_sound_effect', {
    soundName: 'random.click',
    soundCategory: 0,
    x: 0,
    y: 0,
    z: 0,
    volume: 10,
    pitch: 63,
  });
}
function generateMOTD() {
  const value = '§1Fre§fnch§cify';
  const value2 = '§aHypixel QOL Proxy';
  const value3 = config.host || '???';
  const value4 = config.port || 25565;
  const value5 = value4 === 25565 ? value3 : `${value3}:${value4}`;
  return `${value} §8| ${value2}\n§7Connected to: §e${value5}`;
}
let favicon = null;
try {
  const joined2 = path.join(process.cwd(), 'favicon.png');
  const fileSync = fs.readFileSync(joined2);
  favicon = `data:image/png;base64,${fileSync.toString('base64')}`;
} catch (err) {
  console.warn('Icon not found (favicon.png)');
}
function setDisabledFalseRecAndRemoveWhitelist(arg) {
  if (arg && typeof arg === 'object') {
    for (const key of Object.keys(arg)) {
      const value = arg[key];
      if (key === 'whitelistedCommands') {
        delete arg[key];
        continue;
      }
      if (key === 'disabled' && value === true) {
        arg[key] = false;
        continue;
      }
      if (value && typeof value === 'object') {
        setDisabledFalseRecAndRemoveWhitelist(value);
      }
    }
  }
  return arg;
}
function tryModifyJsonBuffer(arg) {
  try {
    const str = arg.toString('utf8');
    const parsed = JSON.parse(str);
    setDisabledFalseRecAndRemoveWhitelist(parsed);
    const list = Buffer.from(JSON.stringify(parsed), 'utf8');
    return list;
  } catch (e) {
    return arg;
  }
}
const port = 25566;
const server = mc.createServer({
  host: '127.0.0.1',
  port,
  version: config.version,
  'online-mode': true,
  favicon,
  motd: generateMOTD(),
  maxPlayers: 69,
});
server.on('login', (localClient) => {
  localClient.on('packet', (arg, arg2) => {
    if (arg2.name === 'arm_animation') {
      const ensureEntityDataResult = ensureEntityData('self');
      const now = Date.now();
      const lastSwing = now - ensureEntityDataResult.lastSwing;
    }
  });
  function refreshPlayerInTab(arg, arg2) {
    const team = playerStyles[arg];
    if (!team) {
      return;
    }
    let suffix = teamsCache[team]?.suffix || '';
    let prefix = teamsCache[team]?.prefix || '';
    if (featureToggles.flags.nametag && playerFlagTags.has(arg)) {
      const { tagText, colorCode } = playerFlagTags.get(arg);
      const value = `${colorCode}${tagText} ` + prefix;
      if (value.length <= 16) {
        prefix = value;
      }
    }
    let value2 = '';
    if (featureToggles.seraph.nametag && playerSeraphTags.has(arg)) {
      const { tagText: tagText2, colorCode: colorCode2 } = playerSeraphTags.get(arg);
      value2 = ` §7[${colorCode2}${tagText2}§7]`;
    } else if (featureToggles.ping.nametag && playerPings.has(arg)) {
      const entry = playerPings.get(arg);
      value2 = ` §7[${getPingColor(entry)}${entry}§7]`;
    }
    const value3 = suffix + value2;
    if (value3.length <= 16) {
      suffix = value3;
    }
    if (teamsCache[team]) {
      const value4 = {
        team,
        mode: 2,
        name: team,
        prefix,
        suffix,
        friendlyFire: 3,
        nameTagVisibility: 'always',
        color: 0,
      };
      localClient.write('scoreboard_team', value4);
    }
  }
  global.refreshPlayerInTab = refreshPlayerInTab;
  setTimeout(() => {
    const value = ['', { text: '§8===============================' }];
    const value2 = [
      '',
      { text: '[', color: 'gray' },
      { text: 'Fre', color: 'dark_blue' },
      { text: 'nch', color: 'white' },
      { text: 'ify', color: 'red' },
      { text: '] ', color: 'gray' },
      { text: '§aSuccessfully Loaded!', color: 'green' },
    ];
    const value3 = [
      '',
      { text: '[', color: 'gray' },
      { text: 'Fre', color: 'dark_blue' },
      { text: 'nch', color: 'white' },
      { text: 'ify', color: 'red' },
      { text: '] ', color: 'gray' },
      { text: 'Type ', color: 'white' },
      { text: '.f help', color: 'gold', bold: true },
      { text: ' §7for commands & features', color: 'white' },
    ];
    const value4 = ['', { text: '§8===============================' }];
    for (const value5 of [value, value2, value3, value4]) {
      localClient.write('chat', { message: JSON.stringify(value5), position: 0 });
    }
  }, 5000);
  const remoteClient = mc.createClient({
    host: config.host,
    port: config.port,
    username: localClient.username,
    auth: config.auth,
    version: config.version,
    tcpNoDelay: true,
  });
  localClient.bot = remoteClient;
  localClient.on('packet', (arg, arg2) => {
    if (remoteClient.state === mc.states.PLAY && arg2.state === mc.states.PLAY) {
      if (arg2.name === 'chat') {
        let value = '';
        try {
          const parsed = JSON.parse(arg.message);
          value = extractText(parsed);
        } catch {
          value = arg.message;
        }
        const trimmedMsgText = value.trim();
        const lower = trimmedMsgText.toLowerCase();
        const parts = trimmedMsgText.split(/\s+/);
        if (!checkCommandSafety(value, localClient)) {
          return;
        }
        if (lower.startsWith('.o check')) {
          (async () => {
            const trimmed = trimmedMsgText.slice(9).trim();
            if (!trimmed) {
              sendFeedback(localClient, 'Please provide a player name.', 'red');
              return;
            }
            try {
              const res = await fetch(`https://api.mojang.com/users/profiles/minecraft/${trimmed}`);
              if (!res.ok) {
                sendFeedback(localClient, `Unable to find "${trimmed}"`, 'red');
                return;
              }
              const id = (await res.json()).id;
              const hypixelPlayerData = await getHypixelPlayerData(trimmed);
              if (hypixelPlayerData) {
                setCachedHypixelStats(trimmed, hypixelPlayerData);
              }
              if (!hypixelPlayerData.success || !hypixelPlayerData.player) {
                sendFeedback(localClient, `Unable to find data for "${trimmed}"`, 'red');
                return;
              }
              const value = hypixelPlayerData.player.displayname || trimmed;
              let text = null;
              let value2 = null;
              let value3 = null;
              if (blacklistEnabled && id) {
                try {
                  const seraphData = await fetchSeraphData(id);
                  if (seraphData && seraphData.success && seraphData.data?.blacklist?.tagged) {
                    const blacklist = seraphData.data.blacklist;
                    value3 = blacklist;
                    const value4 = value3.report_type || 'Blacklisted';
                    text = value4.replace(/_/g, ' ').replace(/\b\w/g, (arg) => arg.toUpperCase());
                    value2 = blacklist.reason || text;
                  }
                } catch (err) {
                  log.warn(`[Seraph] Check error for ${value}`);
                }
              }
              const value5 = hypixelPlayerData.player.newPackageRank || 'NONE';
              const value6 = hypixelPlayerData.player.monthlyPackageRank || 'NONE';
              let value7 = '§7';
              if (value5 === 'MVP_PLUS' && value6 === 'SUPERSTAR') {
                value7 = '§6';
              } else if (value5 === 'MVP' || value5 === 'MVP_PLUS') {
                value7 = '§b';
              } else if (value5 === 'VIP' || value5 === 'VIP_PLUS') {
                value7 = '§a';
              } else {
                value7 = '§7';
              }
              playerColors.set(value, value7);
              const lower = (config.overlayGamemode || 'bedwars').toLowerCase();
              let value8 = '';
              let value9;
              let value10 = '';
              if (lower === 'bedwars') {
                value9 = hypixelPlayerData.player.stats?.Bedwars;
                if (!value9) {
                  sendFeedback(localClient, `No Bedwars stats for "${value}"`, 'red');
                  return;
                }
                const value11 = value9.Experience || 0;
                const floored = Math.floor(expToStars(value11));
                const int = parseInt(value9.final_kills_bedwars || 0);
                const int2 = parseInt(value9.final_deaths_bedwars || 1);
                const toFixedResult = (int / int2).toFixed(int / int2 < 10 ? 2 : 1);
                value8 = `${getPrestigeColor(floored)} ${getFkdrColor(toFixedResult)} §7FKDR`;
              } else if (lower === 'duel') {
                value9 = hypixelPlayerData.player.stats?.Duels;
                if (!value9) {
                  sendFeedback(localClient, `No Duel stats for "${value}"`, 'red');
                  return;
                }
                const int3 = parseInt(value9.wins || 0);
                const int4 = parseInt(value9.losses || 1);
                const toFixedResult2 = (int3 / int4).toFixed(int3 / int4 < 10 ? 2 : 1);
                const int5 = parseInt(value9.kills || 0);
                const int6 = parseInt(value9.deaths || 1);
                const toFixedResult3 = (int5 / int6).toFixed(int5 / int6 < 10 ? 2 : 1);
                const duelWinsColor = getDuelWinsColor(int3);
                const duelWlrColor = getDuelWlrColor(toFixedResult2);
                const duelKdrColor = getDuelKdrColor(toFixedResult3);
                value8 = `Wins: ${duelWinsColor}${int3} §7WLR: ${duelWlrColor}${toFixedResult2} §7KDR: ${duelKdrColor}${toFixedResult3}`;
              } else if (lower === 'skywars') {
                value9 = hypixelPlayerData.player.stats?.SkyWars;
                if (!value9) {
                  sendFeedback(localClient, `No SkyWars stats for "${value}"`, 'red');
                  return;
                }
                const value12 = hypixelPlayerData.player.achievements?.skywars_you_re_a_star || 0;
                const value13 = value9.levelFormattedWithBrackets?.trim() || `§b[${value12}]§r`;
                value10 = `${value13} `;
                const int7 = parseInt(value9.kills || 0);
                const int8 = parseInt(value9.deaths || 1);
                const int9 = parseInt(value9.wins || 0);
                const int10 = parseInt(value9.losses || 1);
                const toFixedResult4 = (int7 / int8).toFixed(int7 / int8 < 10 ? 2 : 1);
                const toFixedResult5 = (int9 / int10).toFixed(int9 / int10 < 10 ? 2 : 1);
                value8 = `KDR: ${getKdrColor(toFixedResult4)}${toFixedResult4} §7WLR: ${getWlrColor(toFixedResult5)}${toFixedResult5}`;
              } else if (lower === 'bedwarsduels') {
                const value14 = hypixelPlayerData.player?.stats?.Bedwars || {};
                const value15 = hypixelPlayerData.player?.stats?.Duels || {};
                const floored2 = Math.floor(expToStars(value14.Experience || 0));
                const value16 = value14.final_kills_bedwars || 0;
                const value17 = value14.final_deaths_bedwars || 1;
                const value18 = value16 / value17;
                const value19 = value15.wins || 0;
                const value20 = value15.losses || 1;
                const value21 = value19 / value20;
                const value22 = value15.kills || 0;
                const value23 = value15.deaths || 1;
                const value24 = value22 / value23;
                const value25 = value15.bedwars_duel_wins ?? value15.wins_bedwars ?? 0;
                const value26 = value15.bedwars_duel_losses ?? value15.losses_bedwars ?? 0;
                const value27 = value26 === 0 ? value25 : value25 / value26;
                const powResult = Math.pow(Math.cbrt(value21 * value24 * value18), 0.6);
                const powResult2 = Math.pow(Math.sqrt(value19 * floored2), 0.4);
                const value28 = powResult * powResult2;
                value8 = `§7BW-Duels: ${getBwdScoreColor(value28)} §7WLR: ${getDuelWlrColor(value27)}${value27.toFixed(2)}`;
              } else {
                sendFeedback(localClient, `Mode "${lower}" not supported in .o check.`, 'red');
                return;
              }
              let value29 = [];
              if (text && value3) {
                const value30 = TAG_RENDER_CONFIG[text] || { color: 'red', text };
                const value31 = value3.timestamp ? Math.floor((Date.now() - value3.timestamp) / 86400000) : '?';
                const value32 = MC_COLOR_CODE[value30.color] || '§c';
                value29 = [
                  { text: ' [', color: 'gray' },
                  {
                    text: value30.text,
                    color: value30.color,
                    hoverEvent: {
                      action: 'show_text',
                      value: value3.tooltip || `${value32}${text}§r\n${value2}\n§7- ${value31} days ago`,
                    },
                  },
                  { text: ']', color: 'gray' },
                ];
              }
              const value33 = {
                text: '',
                extra: [
                  { text: '§7[§1Fre§fnch§cify§7] ' },
                  { text: `${value10}${value7}${value} §7- ${value8}` },
                  ...value29,
                ],
              };
              localClient.write('chat', { message: JSON.stringify(value33), position: 0 });
            } catch (err) {
              console.error('[.o check error]', err);
              sendFeedback(localClient, `Error checking "${trimmed}"`, 'red');
            }
          })();
          return;
        }
        if (lower === '.f settings') {
          const featureToggles2 = config.featureToggles;
          const line = (value, text, color = 'aqua') => [{ text: '\n  §9• §f' + value + ': ' }, { text, color }];
          const onOff = (arg) => (arg ? '§aON' : '§cOFF');
          const value2 = [
            '',
            { text: '§8§l===== §1FRE§fNCH§cIFY §fSETTINGS §8§l=====\n' },
            { text: '§a§lGENERAL\n' },
            ...line('AutoWho', onOff(autoWhoEnabled)),
            ...line('Sounds', onOff(soundEnabled)),
            ...line('AutoGL', onOff(autoglEnabled)),
            ...line('NumberDenicker', onOff(numberDenickerEnabled)),
            ...line('Nick Mode', nickMode === 'KEYWORD' ? `KEYWORD (${nickKeywords.length})` : nickMode, 'yellow'),
            { text: '\n\n§e§lOVERLAY\n' },
            ...line('Overlay Enabled', onOff(OverlayEnabled)),
            ...line('Overlay Mode', config.overlay.mode.toUpperCase(), 'gold'),
            ...line('Gamemode', config.overlayGamemode?.toUpperCase() ?? 'UNKNOWN', 'gold'),
            ...line('Minimum Stars', `${minStars}`, 'aqua'),
            ...line('Minimum FKDR', `${minFkdr}`, 'aqua'),
            ...line('Fresh', onOff(freshEnabled)),
            ...line('Blacklist', onOff(blacklistEnabled)),
            { text: '\n\n§c§lANTI-CHEAT FLAGS\n' },
            ...line('Autoblock', onOff(flagHackerEnabled)),
            ...line('NoSlow', onOff(noSlowEnabled)),
            ...line('Scaffold', onOff(scaffoldEnabled)),
            ...line('LegitScaff', onOff(legitScaffEnabled)),
            { text: '\n\n§b§lCHAT\n' },
            ...line('ChatCleaner', onOff(chatCleanerEnabled)),
            { text: '\n\n§9§lNAMETAGS\n' },
            ...line('Ping', onOff(featureToggles2.ping.nametag)),
            ...line('Seraph', onOff(featureToggles2.seraph.nametag)),
            ...line('Flags', onOff(featureToggles2.flags.nametag)),
            { text: '\n\n§8Use §b.f help §8for commands\n' },
          ];
          localClient.write('chat', { message: JSON.stringify(value2), position: 0 });
          localClient.write('named_sound_effect', {
            soundName: 'random.click',
            soundCategory: 0,
            x: 0,
            y: 0,
            z: 0,
            volume: 10,
            pitch: 63,
          });
          return;
        }
        const value3 = [
          {
            title: '§aSETTINGS',
            commands: [
              { label: '.f settings', desc: 'Show current settings' },
              { label: '.f autowho', desc: 'Toggle Auto-Who' },
              { label: '.f sound', desc: 'Toggle flag sounds' },
              { label: '.f blacklist', desc: 'Toggle Seraph blacklist' },
              { label: '.f fresh', desc: 'Toggle fresh overlay' },
              { label: '.f debug', desc: 'Toggle debug logs in console' },
              { label: '.f nick "Name"', desc: 'Set your nickname' },
              { label: '.f who', desc: 'Scan TAB players' },
              { label: '.f items', desc: 'Scan Slumber Items' },
              { label: '.f qb "Name"', desc: "Copy someone's quickbuy" },
              { label: '.f autogl', desc: 'Auto good luck' },
              { label: '.f glmessage "msg"', desc: 'Set GL message' },
              { label: '.f nd', desc: 'Toggle Number Denicker' },
              { label: '.f partytracker', desc: 'Toggle Party Tracker (Experimental)' },
            ],
          },
          {
            title: '§cANTI-CHEAT FLAGS',
            commands: [
              { label: '.f autoblock', desc: 'Toggle Autoblock' },
              { label: '.f noslow', desc: 'Toggle NoSlow' },
              { label: '.f scaffold', desc: 'Toggle Scaffold' },
              { label: '.f legitscaff', desc: 'Toggle LegitScaff' },
            ],
          },
          { title: '§bCHAT', commands: [{ label: '.f chatcleaner', desc: 'Toggle Chat Cleaner' }] },
          {
            title: '§6API KEYS',
            commands: [
              { label: '.f hkey "key"', desc: 'Set Hypixel API key' },
              { label: '.f skey "key"', desc: 'Set Seraph API key' },
              { label: '.f wskey "key"', desc: 'Set Winstreak API key' },
              { label: '.f ndkey "key"', desc: 'Set Aurora API key for Number Denicker' },
            ],
          },
          {
            title: '§9NAMETAG FEATURES',
            commands: [
              { label: '.f nametag ping', desc: 'Toggle Nametag ping' },
              { label: '.f nametag seraph', desc: 'Toggle seraph tags' },
              { label: '.f nametag flags', desc: 'Toggle flags in Nametags' },
            ],
          },
          {
            title: '§eOVERLAY',
            commands: [
              { label: '.f overlay', desc: 'Toggle overlay on/off' },
              { label: '.f overlay <tab|chat|all|off>', desc: 'Set overlay mode (tab / chat / all / off)' },
              { label: '.o check "Player"', desc: 'Check player stats' },
              { label: '.f ping "Player"', desc: 'Check ping' },
              { label: '.o mode <mode>', desc: 'Change overlay mode' },
              { label: '.o fkdr', desc: 'Set the minimal fkdr for overlay' },
              { label: '.o stars', desc: 'Set the minimal stars for overlay' },
            ],
          },
          {
            title: '§dNICK BOT',
            commands: [
              { label: '.nick', desc: 'Start/stop nick bot' },
              { label: '.n mode og | all | keyword', desc: 'Change filter mode' },
              { label: '.n keyword add <word>', desc: 'Add keyword to search' },
              { label: '.n keyword del <word>', desc: 'Remove keyword' },
              { label: '.n keyword list', desc: 'List all keywords' },
            ],
          },
          {
            title: '§aCONFIG MANAGEMENT',
            commands: [
              { label: '.c save <name>', desc: 'Save current config' },
              { label: '.c load <name>', desc: 'Load saved config' },
              { label: '.c delete <name>', desc: 'Delete saved config' },
              { label: '.c list', desc: 'List all saved configs' },
            ],
          },
        ];
        if (lower === '.f help') {
          localClient.write('chat', {
            message: JSON.stringify({ text: '§8§l===== §1FRE§fNCH§cIFY §fHELP §8§l=====' }),
            position: 0,
          });
          localClient.write('named_sound_effect', {
            soundName: 'random.click',
            soundCategory: 0,
            x: 0,
            y: 0,
            z: 0,
            volume: 10,
            pitch: 63,
          });
          value3.forEach((arg) => {
            localClient.write('chat', {
              message: JSON.stringify({
                text: '§8» ' + arg.title,
                hoverEvent: { action: 'show_text', value: 'Click to see commands' },
                clickEvent: { action: 'run_command', value: `.f _showSection ${arg.title.replace(/§./g, '')}` },
              }),
              position: 0,
            });
          });
          return;
        }
        if (lower.startsWith('.f _showsection ')) {
          const sectionName = trimmedMsgText.slice(16).trim().toLowerCase();
          const found2 = value3.find((arg) => arg.title.replace(/§./g, '').toLowerCase() === sectionName);
          if (!found2) {
            return;
          }
          found2.commands.forEach((arg) => {
            localClient.write('chat', {
              message: JSON.stringify({
                text: '  §9• §b' + arg.label,
                hoverEvent: { action: 'show_text', value: arg.desc },
                clickEvent: { action: 'suggest_command', value: arg.label },
              }),
              position: 0,
            });
          });
          return;
        }
        if (lower === '.f partytracker') {
          partyTrackerEnabled = !partyTrackerEnabled;
          config.partyTrackerEnabled = partyTrackerEnabled;
          saveConfig?.();
          sendStyledToggle(localClient, 'Party Tracker', partyTrackerEnabled);
          return;
        }
        if (lower === '.f chatcleaner') {
          chatCleanerEnabled = !chatCleanerEnabled;
          config.chatCleanerEnabled = chatCleanerEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Chat Cleaner', chatCleanerEnabled);
          return;
        }
        if (lower === '.f sound') {
          soundEnabled = !soundEnabled;
          config.enableFlagSounds = soundEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Sounds', soundEnabled);
          return;
        }
        if (lower === '.f autogl') {
          config.autoglEnabled = !config.autoglEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'AutoGL', config.autoglEnabled);
          return;
        }
        if (lower === '.f nd') {
          numberDenickerEnabled = !numberDenickerEnabled;
          config.numberDenickerEnabled = numberDenickerEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Number Denicker', numberDenickerEnabled);
          return;
        }
        if (lower.startsWith('.f glmessage ')) {
          const glMessage = trimmedMsgText.slice(13).trim();
          if (!glMessage) {
            sendStyledError(localClient, 'GL message required');
            return;
          }
          config.glMessage = glMessage;
          saveConfig();
          sendStyledInfo(localClient, 'AutoGL Message', glMessage, 'a');
          return;
        }
        if (lower.startsWith('.o stars')) {
          const minStars2 = Number(parts[2]);
          if (isNaN(minStars2)) {
            return sendStyledError(localClient, 'Usage: .o stars <number>');
          }
          config.minStars = minStars2;
          saveConfig();
          sendStyledInfo(localClient, 'Min Stars', minStars2);
          return;
        }
        if (lower.startsWith('.o fkdr')) {
          const minFkdr2 = Number(parts[2]);
          if (isNaN(minFkdr2)) {
            return sendStyledError(localClient, 'Usage: .o fkdr <number>');
          }
          config.minFkdr = minFkdr2;
          saveConfig();
          sendStyledInfo(localClient, 'Min FKDR', minFkdr2);
          return;
        }
        if (lower === '.f autowho') {
          autoWhoEnabled = !autoWhoEnabled;
          config.autoWhoEnabled = autoWhoEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'AutoWho', autoWhoEnabled);
          return;
        }
        if (lower === '.f overlay') {
          OverlayEnabled = !OverlayEnabled;
          config.OverlayEnabled = OverlayEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Overlay', OverlayEnabled);
          return;
        }
        if (lower === '.f noslow') {
          noSlowEnabled = !noSlowEnabled;
          config.noSlowEnabled = noSlowEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'NoSlow Flags', noSlowEnabled);
          return;
        }
        if (lower === '.f scaffold') {
          scaffoldEnabled = !scaffoldEnabled;
          config.scaffoldEnabled = scaffoldEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Scaffold Flags', scaffoldEnabled);
          return;
        }
        if (lower.startsWith('.f nick')) {
          const friendNick2 = trimmedMsgText.slice(8).trim().replace(/^"|"$/g, '');
          if (!friendNick2) {
            sendStyledError(localClient, 'Usage: .f nick <Name>');
            return;
          }
          friendNick = friendNick2;
          config.friendNick = friendNick2;
          saveConfig();
          sendStyledInfo(localClient, 'Nick set', friendNick2, 'a');
          return;
        }
        if (lower.startsWith('.o mode ')) {
          const overlayGamemode = parts[2]?.toLowerCase();
          const value4 = ['duel', 'skywars', 'bedwars', 'bedwarsduels'];
          if (!value4.includes(overlayGamemode)) {
            sendStyledError(localClient, 'Modes: duel | skywars | bedwars | bedwarsduels');
            return;
          }
          config.overlayGamemode = overlayGamemode;
          saveConfig();
          sendStyledInfo(localClient, 'Overlay Mode', overlayGamemode, 'a');
          return;
        }
        if (lower.startsWith('.f ping ')) {
          const target = parts[2];
          if (!target) {
            sendStyledError(localClient, 'Usage: .f ping <player>');
            return;
          }
          (async () => {
            try {
              const nameToUuidResult = await nameToUuid(target);
              if (!nameToUuidResult) {
                sendStyledError(localClient, `${target} not found`);
                return;
              }
              const winstreakPing = await fetchWinstreakPing(nameToUuidResult);
              if (winstreakPing === null || winstreakPing === undefined) {
                sendStyledError(localClient, `No ping for ${target}`);
                return;
              }
              let value = '§7';
              let target2 = target;
              try {
                const hypixelPlayerData = await getHypixelPlayerData(target);
                if (hypixelPlayerData?.success && hypixelPlayerData?.player) {
                  target2 = hypixelPlayerData.player.displayname || target;
                  const value2 = hypixelPlayerData.player.newPackageRank || 'NONE';
                  const value3 = hypixelPlayerData.player.monthlyPackageRank || 'NONE';
                  if (value2 === 'MVP_PLUS' && value3 === 'SUPERSTAR') {
                    value = '§6';
                  } else if (value2 === 'MVP' || value2 === 'MVP_PLUS') {
                    value = '§b';
                  } else if (value2 === 'VIP' || value2 === 'VIP_PLUS') {
                    value = '§a';
                  } else {
                    value = '§7';
                  }
                }
              } catch (err) {
                console.warn(`[Ping] Could not fetch rank for ${target}`);
              }
              localClient.write('chat', {
                message: JSON.stringify({
                  text: `§7[§1Fre§fnch§cify§7] ${value}${target2} §7[${getPingColor(winstreakPing)}${winstreakPing}ms§7]`,
                }),
                position: 0,
              });
            } catch (err) {
              console.error(`[Ping] ❌ Error fetching ping for ${target}:`, err);
              sendStyledError(localClient, 'Ping error (see logs)');
            }
          })();
          return;
        }
        if (lower.startsWith('.f nametag')) {
          const lower2 = parts[2]?.toLowerCase();
          if (!lower2) {
            sendStyledError(localClient, 'Options: ping | seraph | flags');
            return;
          }
          if (!featureToggles[lower2]) {
            sendStyledError(localClient, `Unknown feature: ${lower2}`);
            return;
          }
          const nametag = (featureToggles[lower2].nametag = !featureToggles[lower2].nametag);
          config.featureToggles = featureToggles;
          saveConfig();
          sendStyledToggle(localClient, `Nametag ${lower2}`, nametag);
          return;
        }
        if (lower.startsWith('.f hkey')) {
          const trimmed = trimmedMsgText.slice(8).trim();
          setApiKey(localClient, 'Hypixel API', 'hypixelApiKey', trimmed, config, saveConfig);
          if (trimmed) {
            hypixelApiKey = trimmed;
          }
          return;
        }
        if (lower.startsWith('.f wskey')) {
          const trimmed2 = trimmedMsgText.slice(8).trim();
          setApiKey(localClient, 'Winstreak API', 'winstreakKey', trimmed2, config, saveConfig);
          if (trimmed2) {
            winstreakKey = trimmed2;
          }
          return;
        }
        if (lower.startsWith('.f skey')) {
          const trimmed3 = trimmedMsgText.slice(8).trim();
          setApiKey(localClient, 'Seraph API', 'seraphApiKey', trimmed3, config, saveConfig);
          if (trimmed3) {
            seraphApiKey = trimmed3;
          }
          return;
        }
        if (lower.startsWith('.f ndkey')) {
          const trimmed4 = trimmedMsgText.slice(9).trim();
          setApiKey(localClient, 'Aurora API', 'auroraApiKey', trimmed4, config, saveConfig);
          if (trimmed4) {
            auroraApiKey = trimmed4;
          }
          return;
        }
        if (lower.startsWith('.f overlay ')) {
          const mode = parts[2]?.toLowerCase();
          if (!mode) {
            sendStyledInfo(localClient, 'Overlay Mode', overlayConfig.mode, 'a');
            return;
          }
          if (!['tab', 'chat', 'all', 'off'].includes(mode)) {
            sendStyledError(localClient, 'Use: tab | chat | all | off');
            return;
          }
          overlayConfig.mode = mode;
          config.overlay = { mode };
          saveConfig();
          sendStyledInfo(localClient, 'Overlay Mode', mode, 'a');
          return;
        }
        if (lower.startsWith('.n mode ')) {
          const lower3 = parts[2]?.toLowerCase();
          if (lower3 === 'og' || lower3 === 'all') {
            nickMode = lower3.toUpperCase();
            config.nickMode = nickMode;
            saveConfig();
            sendStyledInfo(localClient, 'Nick Mode', nickMode, 'a');
          } else if (lower3 === 'keyword') {
            nickMode = 'KEYWORD';
            config.nickMode = nickMode;
            saveConfig();
            sendStyledInfo(localClient, 'Nick Mode', `KEYWORD (${nickKeywords.length} words)`, 'a');
          } else {
            sendStyledError(localClient, 'Use: .n mode og | all | keyword');
          }
          return;
        }
        if (lower.startsWith('.n keyword add ')) {
          const trimmed5 = trimmedMsgText.slice(15).trim();
          if (!trimmed5) {
            sendStyledError(localClient, 'Usage: .n keyword add <word>');
            return;
          }
          if (nickKeywords.includes(trimmed5.toLowerCase())) {
            sendStyledError(localClient, `"${trimmed5}" already in list`);
            return;
          }
          nickKeywords.push(trimmed5.toLowerCase());
          config.nickKeywords = nickKeywords;
          saveConfig();
          sendStyledInfo(localClient, 'Keyword Added', trimmed5, 'a');
          return;
        }
        if (lower.startsWith('.n keyword del ')) {
          const lower4 = trimmedMsgText.slice(15).trim().toLowerCase();
          if (!lower4) {
            sendStyledError(localClient, 'Usage: .n keyword del <word>');
            return;
          }
          const index = nickKeywords.indexOf(lower4);
          if (index === -1) {
            sendStyledError(localClient, `"${lower4}" not in list`);
            return;
          }
          nickKeywords.splice(index, 1);
          config.nickKeywords = nickKeywords;
          saveConfig();
          sendStyledInfo(localClient, 'Keyword Removed', lower4, 'c');
          return;
        }
        if (lower === '.n keyword list') {
          if (nickKeywords.length === 0) {
            sendStyledInfo(localClient, 'Keywords', 'None', 'c');
          } else {
            localClient.write('chat', {
              message: JSON.stringify({ text: `§7[§1Fre§fnch§cify§7] §fKeywords: §a${nickKeywords.join('§7, §a')}` }),
              position: 0,
            });
          }
          return;
        }
        if (lower.startsWith('.c save ')) {
          const trimmed6 = trimmedMsgText.slice(8).trim();
          if (!trimmed6) {
            sendStyledError(localClient, 'Use: .c save <name>');
            return;
          }
          const saveConfigToFileResult = saveConfigToFile(trimmed6);
          if (saveConfigToFileResult) {
            sendStyledInfo(localClient, 'Config Saved', trimmed6, 'a');
          } else {
            sendStyledError(localClient, 'Failed to save config');
          }
          return;
        }
        if (lower.startsWith('.c load ')) {
          const trimmed7 = trimmedMsgText.slice(8).trim();
          if (!trimmed7) {
            sendStyledError(localClient, 'Use: .c load <name>');
            return;
          }
          const configFromFile = loadConfigFromFile(trimmed7);
          if (configFromFile) {
            Object.assign(config, configFromFile);
            saveConfig();
            hypixelApiKey = config.hypixelApiKey ?? '';
            seraphApiKey = config.seraphApiKey ?? '';
            winstreakKey = config.winstreakKey ?? '';
            auroraApiKey = config.auroraApiKey ?? '';
            overlayConfig.mode = config.overlay?.mode ?? 'off';
            nickMode = config.nickMode ?? 'All';
            nickKeywords = config.nickKeywords ?? [];
            flagHackerEnabled = config.flagHackerEnabled ?? true;
            noSlowEnabled = config.noSlowEnabled ?? true;
            scaffoldEnabled = config.scaffoldEnabled ?? true;
            legitScaffEnabled = config.legitScaffEnabled ?? true;
            blacklistEnabled = config.blacklistEnabled ?? true;
            freshEnabled = config.freshEnabled ?? false;
            numberDenickerEnabled = config.numberDenickerEnabled ?? true;
            debugEnabled = config.debugEnabled ?? false;
            chatCleanerEnabled = config.chatCleanerEnabled ?? false;
            minStars = config.minStars ?? 100;
            minFkdr = config.minFkdr ?? 1.5;
            soundEnabled = config.enableFlagSounds ?? true;
            autoWhoEnabled = config.autoWhoEnabled ?? true;
            autoglEnabled = config.autoglEnabled ?? true;
            OverlayEnabled = config.OverlayEnabled ?? false;
            partyTrackerEnabled = config.partyTrackerEnabled ?? true;
            nukerEnabled = config.nukerEnabled ?? true;
            sendStyledInfo(localClient, 'Config Loaded', trimmed7, 'a');
          } else {
            sendStyledError(localClient, `Config '${trimmed7}' not found`);
          }
          return;
        }
        if (lower.startsWith('.c delete ')) {
          const trimmed8 = trimmedMsgText.slice(10).trim();
          if (!trimmed8) {
            sendStyledError(localClient, 'Use: .c delete <name>');
            return;
          }
          const deleteConfigFileResult = deleteConfigFile(trimmed8);
          if (deleteConfigFileResult) {
            sendStyledInfo(localClient, 'Config Deleted', trimmed8, 'c');
          } else {
            sendStyledError(localClient, `Config '${trimmed8}' not found`);
          }
          return;
        }
        if (lower === '.c list') {
          const listConfigFilesResult = listConfigFiles();
          if (listConfigFilesResult.length === 0) {
            sendStyledInfo(localClient, 'Saved Configs', 'None', 'c');
          } else {
            localClient.write('chat', {
              message: JSON.stringify({
                text: `§7[§1Fre§fnch§cify§7] §fSaved Configs: §a${listConfigFilesResult.join('§7, §a')}`,
              }),
              position: 0,
            });
          }
          return;
        }
        if (lower === '.nick') {
          if (globalThis.nickSearchActive) {
            clearInterval(globalThis.afkInterval);
            clearInterval(globalThis.nickRetryInterval);
            globalThis.nickSearchActive = false;
            sendStyledToggle(localClient, 'Nick Bot', false);
            return;
          }
          globalThis.nickSearchActive = true;
          sendStyledToggle(localClient, 'Nick Bot', true);
          setTimeout(() => {
            remoteClient.write('chat', { message: '/nick help setrandom' });
          }, 2500);
          globalThis.nickRetryInterval = setInterval(() => {
            if (!globalThis.nickSearchActive) {
              return;
            }
            remoteClient.write('close_window', { windowId: currentWindowId ?? 0 });
            setTimeout(() => {
              remoteClient.write('chat', { message: '/nick help setrandom' });
            }, 300);
          }, 1000);
          return;
        }
        if (lower.startsWith('.f qb ')) {
          const player = parts[2];
          if (!player) {
            sendStyledError(localClient, 'Usage: .f qb <player>');
            return;
          }
          sendStyledInfo(localClient, 'QuickBuy', `Loading ${player}...`, 'e');
          (async () => {
            try {
              const res = await fetch(`https://api.mojang.com/users/profiles/minecraft/${player}`);
              if (!res.ok) {
                sendStyledError(localClient, 'Player not found');
                return;
              }
              const data = await res.json();
              const cleaned = data.id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
              remoteClient.write('chat', { message: `/viewquickbuy ${cleaned}` });
              const handler = (arg) => {
                if (!arg.windowId || !arg.items) {
                  return;
                }
                const item = arg.items[53];
                if (!item) {
                  return;
                }
                remoteClient.write('window_click', { windowId: arg.windowId, slot: 53, mouseButton: 0, mode: 0, item });
                sendStyledInfo(localClient, 'QuickBuy', 'Copied', 'a');
                remoteClient.removeListener('window_items', handler);
              };
              remoteClient.on('window_items', handler);
            } catch {
              sendStyledError(localClient, 'QuickBuy error');
            }
          })();
          return;
        }
        if (lower === '.f items') {
          remoteClient.write('chat', { message: '/viewslumberitems' });
          setTimeout(() => {
            const handler = (arg) => {
              if (!arg.windowId || !arg.items) {
                return;
              }
              const value = [];
              const strip = (arg) => arg.replace(/§[0-9A-FK-OR]/gi, '');
              for (const item of arg.items) {
                const value2 = item?.nbtData?.value?.display?.value;
                const value3 = value2?.Lore?.value?.value;
                if (!value3) {
                  continue;
                }
                const found = value3.find((arg) => arg.includes('Total items:'));
                if (!found) {
                  continue;
                }
                const int = parseInt(strip(found).split(':')[1]);
                if (int < 450) {
                  continue;
                }
                const value4 = value2.Name?.value || 'Unknown';
                if (strip(value4).toLowerCase().includes('proof of success')) {
                  continue;
                }
                value.push(`§f- ${value4} §8(§a${int}§7/§c500§8)`);
              }
              if (value.length) {
                localClient.write('chat', {
                  message: JSON.stringify({ text: '§7[§1Fre§fnch§cify§7] §aItems to trade:\n' + value.join('\n') }),
                });
              } else {
                sendStyledInfo(localClient, 'Items', 'Nothing found', 'c');
              }
              localClient.write('close_window', { windowId: arg.windowId });
              remoteClient.removeListener('window_items', handler);
            };
            remoteClient.on('window_items', handler);
          }, 0);
          return;
        }
        if (lower === '.f legitscaff') {
          legitScaffEnabled = !legitScaffEnabled;
          config.legitScaffEnabled = legitScaffEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'LegitScaff Flags', legitScaffEnabled);
          return;
        }
        if (lower === '.f autoblock') {
          flagHackerEnabled = !flagHackerEnabled;
          config.flagHackerEnabled = flagHackerEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Autoblock Flags', flagHackerEnabled);
          return;
        }
        if (lower === '.f blacklist') {
          blacklistEnabled = !blacklistEnabled;
          config.blacklistEnabled = blacklistEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Blacklist', blacklistEnabled);
          return;
        }
        if (lower === '.f fresh') {
          freshEnabled = !freshEnabled;
          config.freshEnabled = freshEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Fresh Overlay', freshEnabled);
          return;
        }
        if (lower === '.f debug') {
          debugEnabled = !debugEnabled;
          config.debugEnabled = debugEnabled;
          saveConfig();
          sendStyledToggle(localClient, 'Debug Mode', debugEnabled);
          if (debugEnabled) {
            localClient.write('chat', {
              message: JSON.stringify({ text: '§7[§1Fre§fnch§cify§7] §aDebug logs are now visible in console' }),
              position: 0,
            });
          }
          return;
        }
      }
      remoteClient.write(arg2.name, arg);
    }
  });
  remoteClient.on('packet', (data, arg) => {
    if (arg.name === 'custom_payload' && data.channel && data.channel === 'badlion:mods') {
      const data2 = tryModifyJsonBuffer(data.data);
      if (data2 !== data.data) {
        const value = { channel: data.channel, data: data2 };
        localClient.write('custom_payload', value);
        return;
      }
    }
    if (arg.name === 'plugin_message' && data.tag && data.tag === 'badlion:mods') {
      const data3 = tryModifyJsonBuffer(data.data);
      if (data3 !== data.data) {
        localClient.write('plugin_message', { tag: data.tag, data: data3 });
        return;
      }
    }
    if (arg.name === 'set_slot' && globalThis.nickSearchActive) {
      const item = data.item;
      if (item?.nbtData?.type === 'compound' && item.nbtData.value?.pages?.type === 'list') {
        const value2 = item.nbtData.value.pages.value?.value || [];
        const trimmed = value2
          .map((arg) => {
            try {
              const value = typeof arg === 'string' ? JSON.parse(arg) : arg;
              return extractText(value);
            } catch {
              return typeof arg === 'string' ? arg : '';
            }
          })
          .join(' ')
          .replace(/§./g, '')
          .trim();
        const bannedWords = ['generated', 'random', 'username', 'for', 'you', 'use', 'name', 'try', 'again'];
        const filtered = trimmed
          .split(/[^A-Za-z0-9_]+/)
          .filter((arg) => /^[\w]{3,16}$/.test(arg) && !bannedWords.includes(arg.toLowerCase()));
        if (filtered.length > 0) {
        }
        const found2 = filtered.find((arg) => arg !== lastNick && isNickAcceptable(arg));
        if (found2) {
          lastNick = found2;
          remoteClient.write('chat', { message: `/nick actuallyset ${found2} respawn` });
          sendFeedback(localClient, `Nick found: ${found2}`, 'green');
          globalThis.nickSearchActive = false;
          clearInterval(globalThis.afkInterval);
          clearInterval(globalThis.nickRetryInterval);
        }
      }
    }
    if (arg.name === 'open_window') {
      currentWindowId = data.windowId;
    }
    if (localClient.state === mc.states.PLAY && arg.state === mc.states.PLAY) {
      if (arg.name === 'chat' && chatCleanerEnabled) {
        let value3 = '';
        try {
          const parsed = JSON.parse(data.message);
          value3 = extractText(parsed);
        } catch {
          value3 = data.message;
        }
        if (value3) {
          const text = value3.replace(/§./g, '').trim();
          if (/\+\d+ tokens! \(.*\)/.test(text)) {
            const value4 = { text, color: 'gray' };
            data.message = JSON.stringify(value4);
          } else {
            for (let value5 = 0; value5 < CHAT_CLEANER_PATTERNS.length; value5++) {
              const value6 = CHAT_CLEANER_PATTERNS[value5];
              if (value6.test(text)) {
                return;
              }
            }
          }
        }
      }
      localClient.write(arg.name, data);
      handlePacket(arg.name, data, remoteClient, localClient);
      if (arg.name === 'entity_metadata') {
        const metadata = data.metadata;
        const found3 = metadata.find((arg) => arg.key === 2);
        if (found3 && typeof found3.value?.text === 'string') {
          const text2 = found3.value.text;
        }
      }
      if (arg.name === 'chat') {
        let msgText = '';
        try {
          const parsed2 = JSON.parse(data.message);
          msgText = extractText(parsed2);
        } catch {
          msgText = data.message;
        }
        if (mapDetected) {
          handleJoinLine(msgText, localClient, log);
          handleQuitLine(msgText, localClient, log);
        }
        if (isBedwarsStartMessage(msgText) && !numberDenickerGameStarted) {
          numberDenickerGameStarted = true;
          numberDenickerState.clear();
        }
        const isNumberFinalsMessageResult = isNumberFinalsMessage(msgText);
        if (isNumberFinalsMessageResult) {
          processNumberDenicker(
            localClient,
            'finals',
            isNumberFinalsMessageResult.nickName,
            isNumberFinalsMessageResult.finalNumber
          );
        }
        const isNumberBedsMessageResult = isNumberBedsMessage(msgText);
        if (isNumberBedsMessageResult) {
          processNumberDenicker(
            localClient,
            'beds',
            isNumberBedsMessageResult.nickName,
            isNumberBedsMessageResult.bedNumber
          );
        }
        if (msgText.includes('A player has been removed from your lobby')) {
          awaitingBanRemoval = true;
        }
        try {
          const parsed3 = JSON.parse(data.message);
          const value7 = parsed3.text || parsed3.extra?.map((arg) => arg.text).join('') || '';
          if (value7.includes('The game starts in 10 seconds!') && config.autoglEnabled && config.glMessage) {
            remoteClient.write('chat', { message: config.glMessage });
          }
        } catch (e) {}
        if (preQueue && data.message) {
          (async () => {
            try {
              const parsed = JSON.parse(data.message);
              const value = parsed?.text || '';
              const value2 = parsed?.extra || [];
              let value3 = null;
              if (parsed?.clickEvent?.action === 'run_command' && parsed.clickEvent.value) {
                const match = parsed.clickEvent.value.match(/\/socialoptions\s+([A-Za-z0-9_]+)/);
                if (match) {
                  value3 = match[1];
                }
              }
              if (!value3) {
                return;
              }
              let cachedHypixelStats = getCachedHypixelStats(value3);
              if (!cachedHypixelStats) {
                cachedHypixelStats = await getHypixelPlayerData(value3);
                if (cachedHypixelStats) {
                  setCachedHypixelStats(value3, cachedHypixelStats);
                }
              }
              if (cachedHypixelStats) {
                handleHypixelData(cachedHypixelStats, value3, localClient, true);
              } else {
                console.warn(`[PREQUEUE] No Hypixel data for ${value3}`);
              }
              if (blacklistEnabled) {
                try {
                  const nameToUuidResult = await nameToUuid(value3);
                  if (!nameToUuidResult) {
                    console.warn(`[PREQUEUE] No UUID found for ${value3}`);
                  } else {
                    const seraphData = await fetchSeraphData(nameToUuidResult);
                    if (seraphData && seraphData.success && seraphData.data?.blacklist?.tagged) {
                      const blacklist = seraphData.data.blacklist;
                      const value4 = blacklist.report_type || 'Blacklisted';
                      const text = value4.replace(/_/g, ' ').replace(/\b\w/g, (arg) => arg.toUpperCase());
                      const value5 = TAG_RENDER_CONFIG[text] || { color: 'red', text };
                      const tagText = value5.text;
                      const color = value5.color;
                      const value6 = blacklist.reason || text;
                      const value7 = blacklist.timestamp
                        ? Math.floor((Date.now() - blacklist.timestamp) / 86400000)
                        : '?';
                      const colorCode = MC_COLOR_CODE[color] || '§c';
                      playerSeraphTags.set(value3, { tagText, colorCode });
                      const value8 = playerColors.get(value3) || '§f';
                      const value9 = {
                        text: '',
                        extra: [
                          { text: '§7[§1Fre§fnch§cify§7] ' },
                          { text: `${value8}${value3} ` },
                          { text: '[', color: 'gray' },
                          { text: tagText, color },
                          { text: ']', color: 'gray' },
                        ],
                        hoverEvent: {
                          action: 'show_text',
                          value: blacklist.tooltip || `${colorCode}${text}§r\n${value6}\n§7- ${value7} days ago`,
                        },
                      };
                      localClient.write('chat', { message: JSON.stringify(value9), position: 0 });
                    }
                  }
                } catch (err) {
                  console.warn(`[Blacklist] Seraph error for ${value3}: ${err.message}`);
                }
              }
            } catch (err) {
              console.warn('[PREQUEUE] Error during chat processing:', err);
            }
          })();
        }
        if (msgText.includes('You are not allowed to do this!') && globalThis.nickSearchActive) {
          globalThis.nickSearchActive = false;
          clearInterval(globalThis.afkInterval);
          sendFeedback(localClient, "You're not MVP++ silly billy", 'red');
          return;
        }
        const value8 = [
          'Protect your bed',
          'Gather resources',
          'Opponents:',
          'Opponent:',
          'Bed Wars Duels',
          'Players swap teams',
          'All generators are maxed',
          'Select an ultimate',
          'Collect Lucky Blocks',
          'Every few seconds',
          'Become a Soul Collector',
        ];
        const value9 = 3000;
        if (!globalThis.lastTriggerTime) {
          globalThis.lastTriggerTime = 0;
        }
        if (value8.some((arg) => msgText.includes(arg)) && autoWhoEnabled) {
          const lastTriggerTime = Date.now();
          if (lastTriggerTime - globalThis.lastTriggerTime >= value9) {
            globalThis.lastTriggerTime = lastTriggerTime;
            setTimeout(() => {
              remoteClient.write('chat', { message: '/who' });
            }, 200);
            if (
              msgText.includes('Protect your bed') ||
              msgText.includes('Players swap teams') ||
              msgText.includes('All generators are maxed') ||
              msgText.includes('Select an ultimate') ||
              msgText.includes('Collect Lucky Blocks') ||
              msgText.includes('Become a Soul Collector') ||
              msgText.includes('Every few seconds')
            ) {
              config.overlayGamemode = 'bedwars';
              saveConfig();
            } else if (msgText.includes('Gather resources')) {
              config.overlayGamemode = 'skywars';
              saveConfig();
            } else if (msgText.includes('Opponents:') || msgText.includes('Opponent:')) {
              config.overlayGamemode = 'duel';
              saveConfig();
            } else if (msgText.includes('Bed Wars Duels')) {
              config.overlayGamemode = 'bedwarsduels';
              saveConfig();
            }
          }
        }
        if (msgText.startsWith('ONLINE:')) {
          const filtered2 = msgText
            .replace('ONLINE:', '')
            .split(',')
            .map((arg) => arg.trim())
            .filter((arg) => arg.length > 0);
          if (isOverlayEnabled() && hypixelApiKey) {
            processOnlineMessage(filtered2, localClient);
          }
        }
        if (msgText === 'Teams:' || msgText.startsWith('Mode:')) {
          collectingTeams = true;
          teamLines = [];
          return;
        }
        if (collectingTeams && msgText.startsWith('Team #')) {
          teamLines.push(msgText);
          if (teamLines.length > 20) {
            teamLines = teamLines.slice(-20);
          }
          if (isOverlayEnabled() && hypixelApiKey) {
            const cleaned = msgText.replace(/^Team\s+#\d+\s*[:\-]\s*/, '').replace(/\[|\]/g, '');
            const filtered3 = cleaned
              .split(',')
              .map((arg) => arg.trim())
              .filter((arg) => arg.length >= 3 && arg.length <= 16);
            if (filtered3.length > 0) {
              processOnlineMessage(filtered3, localClient);
            }
          }
          return;
        }
        if (collectingTeams && !msgText.startsWith('Team #')) {
          collectingTeams = false;
          teamLines = [];
        }
        if (globalThis.nickSearchActive && msgText.includes('You are AFK. Move around to return from AFK')) {
          const yaw = Math.floor(Math.random() * 360);
          const pitch = Math.floor(Math.random() * 60) - 30;
          remoteClient.write('look', { yaw, pitch, onGround: true });
          sendFeedback(localClient, 'AFK auto-move triggered', 'yellow');
        }
      }
    }
    if (arg.name === 'player_info') {
      const action = data.action;
      const value10 = new Set();
      if (awaitingBanRemoval && action === 'remove_player') {
        awaitingBanRemoval = false;
        (async () => {
          for (const item of data.data) {
            const uuid = item?.uuid;
            if (!uuid) {
              continue;
            }
            const lower = uuid.replace(/-/g, '').toLowerCase();
            let value = uuidNameCache[lower];
            if (!value) {
              try {
                const res = await fetch(`https://sessionserver.mojang.com/session/minecraft/profile/${lower}`);
                if (res.ok) {
                  const data2 = await res.json();
                  value = data2.name;
                  if (value) {
                    uuidNameCache[lower] = value;
                  }
                }
              } catch (err) {
                continue;
              }
            }
            if (value) {
              const value2 = playerColors.get(value) || '§c';
              localClient.write('chat', {
                message: JSON.stringify({
                  text: '',
                  extra: [
                    { text: '§7[§1Fre§fnch§cify§7] ', bold: true },
                    { text: `${value2}${value} `, bold: true },
                    { text: 'has been ', color: 'gray' },
                    { text: 'BANNED', color: 'dark_red', bold: true },
                    { text: '!', color: 'gray' },
                  ],
                }),
                position: 0,
              });
            }
          }
        })();
      }
      for (const item2 of data.data) {
        const name = item2?.name;
        const uuid = item2?.UUID;
        const gamemode = item2?.gamemode;
        const ping = item2?.ping;
        const displayName = item2?.displayName;
        const properties = item2?.properties;
        const value11 = name && name.length >= 3 && name.length <= 16;
        const value12 = gamemode !== 3;
        const value13 = ping > 0;
        if (value11 && value12 && value13) {
          value10.add(name);
          if (displayName) {
            try {
              const value14 = typeof displayName === 'string' ? JSON.parse(displayName) : displayName;
              const text3 = extractText(value14);
              const match = text3.match(/§[0-9a-fklmnor]/i);
              if (match) {
                playerColors.set(name, match[0]);
              }
            } catch (err) {}
          }
          const found4 = properties?.find((arg) => arg.name === 'textures');
          if (found4?.value) {
            try {
              const base64 = found4.value;
              const str = Buffer.from(base64, 'base64').toString('utf-8');
              const parsed4 = JSON.parse(str);
              const url = parsed4.textures?.SKIN?.url;
              const popResult = url?.split('/').pop();
              if (popResult) {
                skinToUUIDMap.set(popResult, { name, uuid, base64, url });
              }
            } catch (e) {}
          }
        }
        if (action === 'add_player') {
          const uuid2 = item2.uuid;
          const username = item2.name;
          if (uuid2 && username) {
            const uuid3 = uuid2.replace(/-/g, '').toLowerCase();
            uuidNameCache[uuid3] = username;
            tabCache[username] = { ...(tabCache[username] || {}), uuid: uuid3 };
          }
          if (globalThis.isInGame) {
            setTimeout(() => {
              const value = tabCache[username];
              if (!value || Object.keys(value).length <= 1) {
                return;
              }
              updateTab(username, localClient);
            }, 0);
          }
        }
      }
      tabPlayers.clear();
      for (const value15 of value10) {
        tabPlayers.add(value15);
      }
    }
    if (arg.name === 'update_health') {
      const health = data.health;
      if (swMini && globalThis.isMiniMode && health < 8) {
        remoteClient.write('chat', { message: '/l' });
      }
    }
    if (arg.name === 'scoreboard_team') {
      if (data.prefix && data.prefix.startsWith('Diamond II ') && data.suffix && data.suffix.includes('5:55')) {
        for (const key of Object.keys(tabCache)) {
          scheduleTabUpdate(key, localClient);
          refreshPlayerInTab(key, localClient);
        }
      }
      if (data.prefix && data.prefix.startsWith('Diamond II ') && data.suffix && data.suffix.includes('2:55')) {
        if (config.overlayGamemode === 'bedwarsduels') {
          const lastDiamond2_55Time = Date.now();
          if (!globalThis.lastDiamond2_55Time) {
            globalThis.lastDiamond2_55Time = 0;
          }
          if (lastDiamond2_55Time - globalThis.lastDiamond2_55Time >= 5000) {
            globalThis.lastDiamond2_55Time = lastDiamond2_55Time;
            for (const key2 of Object.keys(tabCache)) {
              scheduleTabUpdate(key2, localClient);
              refreshPlayerInTab(key2, localClient);
            }
          }
        }
      }
      if (data.prefix && data.prefix.startsWith('Time Left:') && data.suffix && data.suffix.includes('58')) {
        for (const key3 of Object.keys(tabCache)) {
          scheduleTabUpdate(key3, localClient);
          refreshPlayerInTab(key3, localClient);
        }
      }
      if (data.prefix && data.prefix.startsWith('Refill 2:55')) {
        for (const key4 of Object.keys(tabCache)) {
          scheduleTabUpdate(key4, localClient);
          refreshPlayerInTab(key4, localClient);
        }
      }
      if (data.prefix && data.prefix.includes('Map')) {
        mapDetected = true;
      }
      if (data.prefix) {
        const value16 = ['Red', 'Players left:', 'Time Left:'];
        const value17 = ['Tokens', 'Players:'];
        if (value16.some((arg) => data.prefix.includes(arg))) {
          globalThis.isInGame = true;
        } else if (value17.some((arg) => data.prefix.includes(arg))) {
          globalThis.isInGame = false;
          playerColors.clear();
          clearNumberDenickerState();
        }
      }
      if (data.prefix && data.prefix.includes('Mode: §bMini')) {
        globalThis.isMiniMode = true;
      } else if (data.prefix && data.prefix.includes('Mode:')) {
        globalThis.isMiniMode = false;
      }
      if (data.team === 'team_4') {
        if (data.prefix && data.prefix.includes('Mode')) {
          preQueue = true;
        } else if (data.mode === 1 || (data.prefix && !data.prefix.includes('Mode'))) {
          preQueue = false;
        }
      }
      if (data.prefix && data.prefix.includes('Date:')) {
        collectingTab = true;
        TabPlayers.clear();
      }
      if (collectingTab && data.mode === 3) {
        const value18 = data.prefix || '§f';
        for (const value19 of data.players || []) {
          if (value19.endsWith('§r')) {
            const trimmed2 = value19.replace(/§./g, '').trim();
            if (trimmed2.length >= 3 && trimmed2.length <= 18) {
              TabPlayers.add(trimmed2);
              playerColors.set(trimmed2, value18);
            }
          }
        }
      }
      const team = data.team;
      if (data.mode === 2 && typeof data.team === 'string' && typeof data.prefix === 'string') {
        const team2 = data.team;
        const match2 = data.prefix.match(/§[0-9a-f]/i);
        if (!match2) {
        } else {
          const value20 = match2[0];
          teamColorCache.set(team2, value20);
        }
      }
      if (data.mode === 3 && typeof data.team === 'string' && Array.isArray(data.players)) {
        const team3 = data.team;
        const players = data.players;
        const entry = teamColorCache.get(team3);
        for (const value21 of players) {
          if (typeof value21 !== 'string') {
            continue;
          }
          if (value21.length < 3 || value21.length > 18) {
            continue;
          }
          tabPlayers.add(value21);
          playerColors.set(value21, entry);
        }
      }
      if (data.mode === 0 || data.mode === 2) {
        teamsCache[team] = { prefix: data.prefix || '', suffix: data.suffix || '' };
        for (const value22 in playerPings) {
          if (playerStyles[value22] === team) {
            let suffix = teamsCache[team].suffix || '';
            let prefix = teamsCache[team].prefix || '';
            if (featureToggles.flags.nametag && playerFlagTags.has(value22)) {
              const { tagText, colorCode } = playerFlagTags.get(value22);
              const value24 = `${colorCode}${tagText} ` + prefix;
              if (value24.length <= 16) {
                prefix = value24;
              }
            }
            let value25 = '';
            if (featureToggles.seraph.nametag && playerSeraphTags.has(value22)) {
              const { tagText: tagText2, colorCode: colorCode2 } = playerSeraphTags.get(value22);
              value25 = ` §7[${colorCode2}${tagText2}§7]`;
            } else if (featureToggles.ping.nametag && playerPings.has(value22)) {
              const entry2 = playerPings.get(value22);
              value25 = ` §7[${getPingColor(entry2)}${entry2}§7]`;
            }
            const value26 = suffix + value25;
            if (value26.length <= 16) {
              suffix = value26;
            }
            data.prefix = prefix;
            data.suffix = suffix;
          }
        }
      }
      if (data.mode === 3) {
        for (const value27 of data.players || []) {
          playerStyles[value27] = team;
          let suffix2 = teamsCache[team]?.suffix || '';
          let prefix2 = teamsCache[team]?.prefix || '';
          if (featureToggles.flags.nametag && playerFlagTags.has(value27)) {
            const { tagText: tagText3, colorCode: colorCode3 } = playerFlagTags.get(value27);
            const value28 = `${colorCode3}${tagText3} ` + prefix2;
            if (value28.length <= 16) {
              prefix2 = value28;
            }
          }
          let value29 = '';
          if (featureToggles.seraph.nametag && playerSeraphTags.has(value27)) {
            const { tagText: tagText4, colorCode: colorCode4 } = playerSeraphTags.get(value27);
            value29 = ` §7[${colorCode4}${tagText4}§7]`;
          } else if (featureToggles.ping.nametag && playerPings.has(value27)) {
            const entry3 = playerPings.get(value27);
            value29 = ` §7[${getPingColor(entry3)}${entry3}§7]`;
          }
          const value30 = suffix2 + value29;
          if (value30.length <= 16) {
            suffix2 = value30;
          }
          if (teamsCache[team]) {
            const value31 = {
              team,
              mode: 2,
              name: team,
              prefix: prefix2,
              suffix: suffix2,
              friendlyFire: 3,
              nameTagVisibility: 'always',
              color: 0,
            };
            localClient.write('scoreboard_team', value31);
          }
        }
      }
      if (data.mode === 4) {
        for (const value32 of data.players || []) {
          delete playerStyles[value32];
          playerPings.delete(value32);
        }
      }
      try {
        const color = data.color;
        const value33 = data.players || [];
        value33.forEach((arg) => {
          playerTeamColors.set(arg, color);
        });
      } catch (err) {
        console.error('[Teams -> Checks] Error:', err);
      }
      localClient.write(arg.name, data);
      return;
    }
  });
  localClient.on('end', () => {
    remoteClient.end('Local client disconnected');
  });
  remoteClient.on('end', () => {
    localClient.end('Disconnected from remote server');
  });
  localClient.on('error', (arg) => {
    console.error('[LOCAL ERROR]', arg);
    remoteClient.end('Client side error');
  });
  remoteClient.on('error', (arg) => {
    console.error('[REMOTE ERROR]', arg);
    localClient.end('Server side error');
  });
});
