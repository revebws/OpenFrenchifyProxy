const fs = require('fs');
const path = require('path');
const Vec3 = require('vec3');
const value = require('minecraft-data')('1.8.9');
const value2 = require('prismarine-chunk')(value.version.majorVersion);
const entityData = {};
const checksConfig = {
  NoSlowA: { enabled: true, alerts: true, sound: true, vl: 3, cooldown: 5000 },
  ScaffoldA: { enabled: true, alerts: true, sound: true, vl: 10, pitchThreshold: 40, cooldown: 5000 },
  EagleA: { enabled: true, alerts: true, sound: true, vl: 6, pitchThreshold: 30, cooldown: 3000 },
};
const entityIdToUUID = new Map();
const uuidToName = new Map();
const entityIdToName = new Map();
const lastFlagMessage = new Map();
const trackedEntities = new Map();
const playerTeamColors = new Map();
function now() {
  return Date.now();
}
function isSword(arg) {
  return [276, 267, 272, 283, 268].includes(arg);
}
function getPlayerColorFromUUID(arg) {
  const entry = playerTeamColors.get(arg);
  if (entry) {
    return colorCodes[entry] || 'f';
  }
  const entry2 = uuidToName.get(arg);
  if (entry2) {
    return getColorCodeFromDisplayName(entry2);
  }
  return '7';
}
const colorCodes = {
  dark_red: '4',
  red: 'c',
  gold: '6',
  yellow: 'e',
  green: 'a',
  aqua: 'b',
  blue: '9',
  light_purple: 'd',
  white: 'f',
  gray: '7',
  dark_gray: '8',
  black: '0',
};
function getPlayerColorFromEntityData(arg) {
  for (const [value, value2] of entityIdToUUID.entries()) {
    if (value2 === arg) {
      return getPlayerColor(value);
    }
  }
  return '7';
}
function ensureEntityData(arg) {
  return (entityData[arg] ||= {
    isBlocking: false,
    blockStartTime: 0,
    lastSwing: 0,
    autoblockVL: 0,
    heldItemId: undefined,
    helmetId: undefined,
    helmetColor: 'white',
    scaffoldVL: 0,
    lastMove: null,
    lastYaw: null,
    lastPitch: null,
    lastScaffoldMove: 0,
  });
}
const colorMapping = {
  '#FF0000': 'red',
  '#0000FF': 'blue',
  '#008000': 'lime',
  '#FFFF00': 'yellow',
  '#00FFFF': 'cyan',
  '#FFFFFF': 'white',
  '#800080': 'pink',
  '#808080': 'dark_gray',
};
const minecraftColorMapping = {
  red: 'red',
  blue: 'blue',
  lime: 'green',
  yellow: 'yellow',
  cyan: 'aqua',
  white: 'white',
  pink: 'light_purple',
  dark_gray: 'dark_gray',
};
function toHex(arg) {
  return `#${arg.toString(16).padStart(6, '0').toUpperCase()}`;
}
function getColorNameFromRGB(arg) {
  const toHexResult = toHex(arg);
  return colorMapping[toHexResult] || 'unknown';
}
function getColorCodeFromDisplayName(arg) {
  const match = arg?.match(/§([0-9a-f])/i);
  return match ? match[1] : '7';
}
function generateMessageId(arg, arg2) {
  return `${arg}-${arg2}`;
}
function sendChatComponent(arg, arg2, messageId) {
  arg.write('chat', { message: JSON.stringify(arg2), position: 0, messageId });
}
const value3 = new Map();
const configPath = path.join(process.cwd(), 'config.json');
let cachedConfig = {};
reloadConfig();
function reloadConfig() {
  try {
    if (fs.existsSync(configPath)) {
      cachedConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
  } catch (err) {
    console.error('Error reloading config.json:', err);
  }
}
function isBlock(arg) {
  if (!arg) {
    return false;
  }
  return arg >= 1 && arg <= 255;
}
let selfEntityId = null;
function setSelfEntityId(arg) {
  selfEntityId = arg;
}
function getPlayerColor(arg) {
  const value = entityData[arg];
  if (value?.helmetColor) {
    const value2 = minecraftColorMapping[value.helmetColor] || 'white';
    const entry = entityIdToUUID.get(arg);
    if (entry) {
      playerTeamColors.set(entry, value2);
    }
    return value2;
  }
  const entry2 = entityIdToUUID.get(arg);
  if (entry2) {
    const value3 = value?.helmetColor || 'white';
    playerTeamColors.set(entry2, value3);
  }
  const entry3 = entityIdToName.get(arg);
  const colorCodeFromDisplayName = getColorCodeFromDisplayName(entry3);
  return colorCodeFromDisplayName || '7';
}
function isTeammate(arg, arg2) {
  try {
    if (!arg2 || selfEntityId === null) {
      return false;
    }
    const entry = entityIdToUUID.get(arg2);
    const id = entityIdToUUID.get(selfEntityId) || arg?.profile?.id;
    const value = entityIdToName.get(arg2) || uuidToName.get(entry) || null;
    const value2 = arg?.profile?.name || uuidToName.get(id) || null;
    const value3 = typeof global.getOwnTeamInfo === 'function' ? global.getOwnTeamInfo() : {};
    const friendNick = value3.friendNick;
    const playerColors = value3.playerColors;
    if (entry && id && entry === id) {
      return true;
    }
    if (friendNick && value && value.toLowerCase() === friendNick.toLowerCase()) {
      return true;
    }
    if (playerColors && value) {
      const entry2 = playerColors.get(value);
      let value4 = value2 ? playerColors.get(value2) : undefined;
      if (!value4 && friendNick) {
        value4 = playerColors.get(friendNick);
      }
      if (entry2 && value4 && entry2 === value4) {
        return true;
      }
    }
    return false;
  } catch (err) {
    console.error('⚠ Error in isTeammate:', err);
    return false;
  }
}
const PREFIX = [
  '',
  { text: '[', color: 'gray' },
  { text: 'Fre', color: 'dark_blue' },
  { text: 'nch', color: 'white' },
  { text: 'ify', color: 'red' },
  { text: '] ', color: 'gray' },
];
module.exports = {
  handlePacketFactory,
  getPlayerColorFromUUID,
  getPlayerColorFromEntityData,
  ensureEntityData,
  playerTeamColors,
};
function playSound(value, soundName, value2 = 0, value3 = 0, value4 = 0, volume = 10, pitch = 63) {
  if (!cachedConfig.enableFlagSounds) {
    return;
  }
  value.write('named_sound_effect', {
    soundName,
    soundCategory: 0,
    x: value2 * 8,
    y: value3 * 8,
    z: value4 * 8,
    volume,
    pitch,
  });
}
function makeComponentClickable(arg, username) {
  arg.forEach((arg) => {
    if (arg?.text) {
      arg.clickEvent = { action: 'run_command', value: `/report ${username} cheating` };
      arg.hoverEvent = { action: 'show_text', value: `Report: ${username}` };
    }
  });
  return arg;
}
function buildFlagComponent(arg, arg2, color) {
  const text = entityIdToName.get(arg) || 'Unknown';
  const value = [
    ...PREFIX,
    { text, color: getPlayerColor(arg) },
    { text: ' flagged', color: 'gray' },
    { text: ` ${arg2}`, color },
  ];
  return makeComponentClickable(value, text);
}
function sendFlagMessage(arg, arg2, arg3, arg4) {
  const messageId = generateMessageId(arg2, arg3);
  const now2 = now();
  if (lastFlagMessage.get(messageId) && now2 - lastFlagMessage.get(messageId) < 5000) {
    return;
  }
  sendChatComponent(arg, arg4, messageId);
  lastFlagMessage.set(messageId, now2);
}
function updateTabAndTag(arg, arg2, flagType, arg3) {
  if (arg === 'Unknown') {
    return;
  }
  if (global.tabCache) {
    global.tabCache[arg] = { ...(global.tabCache[arg] || {}), flagged: true, flagType };
    global.updateTab?.(arg, arg2);
  }
  global.setPlayerFlagTag?.(arg, arg3);
  global.refreshPlayerInTab?.(arg);
}
function sendFlag({
  client,
  entityId,
  enabled,
  teammateCheck: teammateCheck = true,
  flagId,
  flagName,
  flagColor,
  tabType,
  tag,
  sound: sound = true,
}) {
  if (enabled && !enabled()) {
    return;
  }
  if (teammateCheck && isTeammate(client, entityId)) {
    return;
  }
  const value = entityIdToName.get(entityId) || 'Unknown';
  if (!entityIdToUUID.get(entityId)) {
    return;
  }
  const flagComponent = buildFlagComponent(entityId, flagName, flagColor);
  sendFlagMessage(client, entityId, flagId, flagComponent);
  updateTabAndTag(value, client, tabType, tag);
  if (sound) {
    playSound(client, 'random.orb');
  }
}
function sendFlagAutoBlock(value, value2, { getFlagHackerEnabled }) {
  sendFlag({
    client: value,
    entityId: value2,
    enabled: getFlagHackerEnabled,
    flagId: 'AutoBlock',
    flagName: 'Autoblock',
    flagColor: 'dark_red',
    tabType: 'Autoblock',
    tag: '§l§4',
  });
}
function sendFlagNoSlow(client, entityId) {
  sendFlag({
    client,
    entityId,
    flagId: 'NoSlowA',
    flagName: 'NoSlow',
    flagColor: 'dark_purple',
    tabType: 'NoSlow',
    tag: '§l§5',
    sound: checksConfig.NoSlowA.sound,
  });
}
function sendFlagScaffold(value, value2, value3, value4, { getScaffoldEnabled }) {
  sendFlag({
    client: value,
    entityId: value2,
    enabled: getScaffoldEnabled,
    flagId: 'ScaffoldA',
    flagName: 'Scaffold',
    flagColor: 'light_purple',
    tabType: 'Scaffold',
    tag: '§l§d',
    sound: checksConfig.ScaffoldA.sound,
  });
}
function sendFlagLegitScaff(value, value2, value3, { getLegitScaffEnabled }) {
  sendFlag({
    client: value,
    entityId: value2,
    enabled: getLegitScaffEnabled,
    flagId: 'EagleA',
    flagName: 'LegitScaff',
    flagColor: 'yellow',
    tabType: 'LegitScaff',
    tag: '§l§e',
    sound: checksConfig.EagleA.sound,
  });
}
function handlePacketFactory({
  getFlagHackerEnabled,
  getNoSlowEnabled,
  getScaffoldEnabled,
  getDebugEnabled,
  getLegitScaffEnabled,
}) {
  return handlePacket;
  function handlePacket(arg, arg2, arg3, arg4) {
    switch (arg) {
      case 'scoreboard_team':
        const value2 = arg4?.profile?.uuid || arg4?.profile?.id || 'unknown';
        break;
      case 'chat': {
        let value3 = '';
        const message = arg2.message;
        try {
          const parsed = JSON.parse(arg2.message);
          if (typeof parsed.text === 'string' && parsed.text.trim() !== '') {
            value3 = parsed.text;
          } else if (Array.isArray(parsed.extra)) {
            value3 = parsed.extra.map((arg) => arg.text || '').join('');
          }
        } catch (err) {}
        if (!value3) {
          break;
        }
        break;
      }
      case 'player_position':
        playerPosition = Vec3(arg2.x, arg2.y, arg2.z);
        if (selfEntityId !== null) {
          const entry = trackedEntities.get(selfEntityId);
          if (entry) {
            entry.position = playerPosition;
          }
        }
        break;
      case 'login':
        if (typeof arg2.entityId !== 'undefined') {
          setSelfEntityId(arg2.entityId);
          if (arg4?.profile?.uuid) {
            entityIdToUUID.set(arg2.entityId, arg4.profile.uuid);
            entityIdToName.set(arg2.entityId, arg4.profile.name || 'Unknown');
            uuidToName.set(arg4.profile.uuid, arg4.profile.name || 'Unknown');
          }
        }
        break;
      case 'named_entity_spawn': {
        entityIdToUUID.set(arg2.entityId, arg2.playerUUID);
        const entry2 = uuidToName.get(arg2.playerUUID);
        const username = entry2?.replace(/§r/gi, '') || entry2;
        entityIdToName.set(arg2.entityId, username);
        trackedEntities.set(arg2.entityId, {
          type: 'player',
          username,
          position: Vec3(arg2.x / 32, arg2.y / 32, arg2.z / 32),
        });
        if (arg2.playerUUID === arg4.profile.uuid) {
          setSelfEntityId(arg2.entityId);
        }
        break;
      }
      case 'player_info':
        for (const item of arg2.data) {
          const uuid = item.uuid;
          if (!uuid) {
            continue;
          }
          if (item.name) {
            const trimmed = item.name.trim();
            uuidToName.set(uuid, trimmed);
          } else {
            uuidToName.delete(uuid);
          }
        }
        for (const [value4, value5] of entityIdToUUID.entries()) {
          if (uuidToName.has(value5)) {
            const entry3 = uuidToName.get(value5);
            entityIdToName.set(value4, entry3);
          }
        }
        break;
      case 'entity_equipment': {
        const ensureEntityDataResult = ensureEntityData(arg2.entityId);
        const itemId = arg2.item?.blockId ?? arg2.item?.itemId;
        if (arg2.slot === 0) {
          ensureEntityDataResult.heldItemId = itemId;
        }
        if (arg2.slot === 4) {
          ensureEntityDataResult.helmetId = itemId;
          if (itemId === 298 && arg2.item?.nbtData?.value?.display?.value?.color?.value) {
            const value6 = arg2.item.nbtData.value.display.value.color.value;
            ensureEntityDataResult.helmetColor = getColorNameFromRGB(value6);
          } else {
            ensureEntityDataResult.helmetColor = 'white';
          }
        }
        break;
      }
      case 'attach_entity': {
        const ensureEntityDataResult2 = ensureEntityData(arg2.entityId);
        if (arg2.vehicleId === -1) {
          ensureEntityDataResult2.isRiding = false;
        } else {
          ensureEntityDataResult2.isRiding = true;
          ensureEntityDataResult2.ridingVehicle = arg2.vehicleId;
        }
        const value7 = entityIdToName.get(arg2.entityId) || `Entity#${arg2.entityId}`;
      }
      case 'entity_metadata': {
        const entry4 = trackedEntities.get(arg2.entityId);
        if (!entry4 || entry4.type !== 'player') {
          break;
        }
        const ensureEntityDataResult3 = ensureEntityData(arg2.entityId);
        const entry5 = entityIdToUUID.get(arg2.entityId);
        const value8 = entityIdToName.get(arg2.entityId) || `Entity#${arg2.entityId}`;
        if (!entry5 || !value8) {
          break;
        }
        if (!Array.isArray(arg2.metadata)) {
          break;
        }
        for (const item2 of arg2.metadata) {
          if (item2.key === 0) {
            const isBlocking = ensureEntityDataResult3.isBlocking;
            const isBlocking2 = (item2.value & 16) !== 0;
            ensureEntityDataResult3.isBlocking = isBlocking2;
            const value9 = ensureEntityDataResult3.isSneaking || false;
            const isSneaking = (item2.value & 2) !== 0;
            ensureEntityDataResult3.isSneaking = isSneaking;
            if (isSneaking && !value9) {
              ensureEntityDataResult3.scaffoldVL = 0;
            }
            if (isBlocking2 && !isBlocking) {
              ensureEntityDataResult3.blockStartTime = now();
            }
            if (checksConfig.EagleA.enabled && getLegitScaffEnabled && getLegitScaffEnabled()) {
              ensureEntityDataResult3.eagleVL ||= 0;
              ensureEntityDataResult3.lastEagleInc ||= 0;
              const pitchThreshold = ensureEntityDataResult3.lastPitch >= checksConfig.EagleA.pitchThreshold;
              const isSneaking2 = ensureEntityDataResult3.isSneaking;
              const heldItemId = ensureEntityDataResult3.heldItemId;
              const isBlockResult = isBlock(heldItemId);
              if (pitchThreshold && isSneaking2 && isBlockResult && ensureEntityDataResult3.speed > 0.029) {
                ensureEntityDataResult3.eagleVL++;
                ensureEntityDataResult3.lastEagleInc = Date.now();
                if (ensureEntityDataResult3.eagleVL >= checksConfig.EagleA.vl) {
                  sendFlagLegitScaff(arg4, arg2.entityId, ensureEntityDataResult3.eagleVL, { getLegitScaffEnabled });
                  ensureEntityDataResult3.eagleVL = 0;
                }
              } else if (Date.now() - ensureEntityDataResult3.lastEagleInc > 1000) {
                ensureEntityDataResult3.eagleVL = Math.max(0, ensureEntityDataResult3.eagleVL - 1);
              }
            }
            if (checksConfig.NoSlowA.enabled && getNoSlowEnabled && getNoSlowEnabled()) {
              const value10 = (item2.value & 8) !== 0;
              const value11 = (item2.value & 16) !== 0;
              const isRiding = !!ensureEntityDataResult3.isRiding;
              const heldItemId2 = ensureEntityDataResult3.heldItemId;
              const included = [
                260, 297, 319, 320, 322, 335, 349, 350, 354, 357, 360, 363, 364, 365, 366, 367, 373, 391, 392, 393, 394,
                396, 400, 411, 412, 413, 423, 424,
              ].includes(heldItemId2);
              const isSwordResult = isSword(heldItemId2);
              ensureEntityDataResult3.noSlowVL ||= 0;
              ensureEntityDataResult3.lastNoSlowTrigger ||= 0;
              ensureEntityDataResult3.lastStopUsingItem ||= null;
              ensureEntityDataResult3.lastStopUsingTime ||= 0;
              const lastNoSlowTrigger = Date.now();
              let value12 = true;
              if (ensureEntityDataResult3.lastStopUsingItem !== null) {
                value12 = heldItemId2 === ensureEntityDataResult3.lastStopUsingItem;
              }
              const value13 =
                value10 &&
                value11 &&
                !isRiding &&
                (included || isSwordResult) &&
                (!value12 || lastNoSlowTrigger - ensureEntityDataResult3.lastStopUsingTime > 700);
              if (value13) {
                ensureEntityDataResult3.lastNoSlowTrigger = lastNoSlowTrigger;
                ensureEntityDataResult3.noSlowVL++;
                if (ensureEntityDataResult3.noSlowVL >= checksConfig.NoSlowA.vl) {
                  if (checksConfig.NoSlowA.alerts) {
                    sendFlagNoSlow(arg4, arg2.entityId, ensureEntityDataResult3.noSlowVL);
                  }
                  ensureEntityDataResult3.noSlowVL = 0;
                }
              } else {
                if (!value11) {
                  ensureEntityDataResult3.lastStopUsingItem = heldItemId2;
                  ensureEntityDataResult3.lastStopUsingTime = lastNoSlowTrigger;
                }
                const lastNoSlowTrigger2 = lastNoSlowTrigger - ensureEntityDataResult3.lastNoSlowTrigger;
                if (lastNoSlowTrigger2 >= 1000 && ensureEntityDataResult3.noSlowVL > 0) {
                  ensureEntityDataResult3.noSlowVL = Math.max(0, ensureEntityDataResult3.noSlowVL - 1);
                  ensureEntityDataResult3.lastNoSlowTrigger = lastNoSlowTrigger;
                }
              }
            }
          }
        }
        break;
      }
      case 'entity_move_look':
      case 'rel_entity_move': {
        const ensureEntityDataResult4 = ensureEntityData(arg2.entityId);
        if (!ensureEntityDataResult4) {
          break;
        }
        const value14 = arg2.dY ?? 0;
        const value15 = arg2.dX ?? 0;
        const value16 = arg2.dZ ?? 0;
        const lastYaw = arg2.yaw ?? ensureEntityDataResult4.lastYaw;
        const lastPitch = arg2.pitch ?? ensureEntityDataResult4.lastPitch;
        const value17 = value14 < -5;
        const value18 = Math.abs(value15) + Math.abs(value16) > 5;
        const value19 = lastPitch >= 50;
        if (value17 && value18 && value19) {
          ensureEntityDataResult4.lastScaffoldMove = Date.now();
        }
        const lastDeltaTime = Date.now();
        if (
          ensureEntityDataResult4.scaffoldVL > 0 &&
          ensureEntityDataResult4.lastScaffoldVLInc &&
          lastDeltaTime - ensureEntityDataResult4.lastScaffoldVLInc > 500
        ) {
          ensureEntityDataResult4.scaffoldVL = 0;
        }
        const value20 = value15;
        const value21 = value16;
        const value22 = 1000;
        if (!ensureEntityDataResult4.lastDeltaTime) {
          ensureEntityDataResult4.lastDeltaTime = lastDeltaTime;
        }
        if (!ensureEntityDataResult4.accumDX) {
          ensureEntityDataResult4.accumDX = 0;
        }
        if (!ensureEntityDataResult4.accumDZ) {
          ensureEntityDataResult4.accumDZ = 0;
        }
        ensureEntityDataResult4.accumDX += Math.abs(value20);
        ensureEntityDataResult4.accumDZ += Math.abs(value21);
        if (lastDeltaTime - ensureEntityDataResult4.lastDeltaTime >= value22) {
          ensureEntityDataResult4.speed =
            Math.sqrt(ensureEntityDataResult4.accumDX ** 2 + ensureEntityDataResult4.accumDZ ** 2) /
            4096 /
            ((lastDeltaTime - ensureEntityDataResult4.lastDeltaTime) / 1000);
          ensureEntityDataResult4.accumDX = 0;
          ensureEntityDataResult4.accumDZ = 0;
          ensureEntityDataResult4.lastDeltaTime = lastDeltaTime;
        }
        ensureEntityDataResult4.lastYaw = lastYaw;
        ensureEntityDataResult4.lastPitch = lastPitch;
        break;
      }
      case 'entity_head_rotation': {
        const ensureEntityDataResult5 = ensureEntityData(arg2.entityId);
        if (!ensureEntityDataResult5) {
          break;
        }
        const headYaw = arg2.headYaw;
        const value23 = ((headYaw + 180) % 360) - 180;
        ensureEntityDataResult5.lastYaw = headYaw;
        ensureEntityDataResult5.lastYawInRange =
          (value23 >= -40 && value23 <= -15) ||
          (value23 >= 50 && value23 <= 75) ||
          (value23 >= 140 && value23 <= 165) ||
          (value23 >= -120 && value23 <= -105);
        break;
      }
      case 'animation': {
        if (arg2.animation !== 0) {
          break;
        }
        const ensureEntityDataResult6 = ensureEntityData(arg2.entityId);
        const value24 = entityIdToName.get(arg2.entityId) || `Entity#${arg2.entityId}`;
        ensureEntityDataResult6.lastSwing = now();
        const value25 = Date.now() - (ensureEntityDataResult6.lastScaffoldMove || 0);
        if (
          getScaffoldEnabled &&
          getScaffoldEnabled() &&
          ensureEntityDataResult6.lastPitch >= checksConfig.ScaffoldA.pitchThreshold
        ) {
          const heldItemId3 = ensureEntityDataResult6.heldItemId;
          const isBlockResult2 = isBlock(heldItemId3);
          if (isBlockResult2 && value25 <= 500) {
            ensureEntityDataResult6.scaffoldVL++;
            ensureEntityDataResult6.lastScaffoldVLInc = Date.now();
            if (ensureEntityDataResult6.scaffoldVL >= checksConfig.ScaffoldA.vl) {
              sendFlagScaffold(
                arg4,
                arg2.entityId,
                ensureEntityDataResult6.scaffoldVL,
                ensureEntityDataResult6.lastYaw,
                ensureEntityDataResult6.lastPitch,
                { getScaffoldEnabled }
              );
              ensureEntityDataResult6.scaffoldVL = 0;
            }
          } else {
            ensureEntityDataResult6.scaffoldVL = Math.max(0, ensureEntityDataResult6.scaffoldVL - 1);
          }
        }
        const isSwordResult2 = isSword(ensureEntityDataResult6.heldItemId);
        const isBlocking3 = ensureEntityDataResult6.isBlocking;
        const value26 = isBlocking3 ? now() - ensureEntityDataResult6.blockStartTime : 0;
        const entry6 = trackedEntities.get(arg2.entityId);
        const position = entry6?.position;
        if (isSwordResult2 && isBlocking3 && value26 > 49) {
          ensureEntityDataResult6.autoblockVL++;
          if (ensureEntityDataResult6.autoblockVL >= 5) {
            sendFlagAutoBlock(arg4, arg2.entityId, { getFlagHackerEnabled });
            ensureEntityDataResult6.autoblockVL = 0;
          }
        } else {
          ensureEntityDataResult6.autoblockVL = Math.max(0, ensureEntityDataResult6.autoblockVL - 1);
        }
        break;
      }
    }
  }
}
