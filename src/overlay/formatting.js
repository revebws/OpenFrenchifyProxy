const LEGACY_TO_JSON = {
  '§0': 'black',
  '§1': 'dark_blue',
  '§2': 'dark_green',
  '§3': 'dark_aqua',
  '§4': 'dark_red',
  '§5': 'dark_purple',
  '§6': 'gold',
  '§7': 'gray',
  '§8': 'dark_gray',
  '§9': 'blue',
  '§a': 'green',
  '§b': 'aqua',
  '§c': 'red',
  '§d': 'light_purple',
  '§e': 'yellow',
  '§f': 'white',
};
const { getPrestigeColor, getPingColor } = require('../utils/colors');
function getNameJson(text, arg) {
  const entry = arg.get(text);
  const color = entry ? LEGACY_TO_JSON[entry] || 'white' : 'white';
  return { color, text };
}
function getPrestigeJson(arg) {
  const prestigeColor = getPrestigeColor(arg);
  const filtered = prestigeColor.split(/(§.)/g).filter(Boolean);
  let color = 'white';
  let value = false;
  let value2 = false;
  const extra = [];
  for (let value3 = 0; value3 < filtered.length; value3++) {
    const text = filtered[value3];
    if (text.startsWith('§')) {
      const lower = text.toLowerCase();
      if (LEGACY_TO_JSON[lower]) {
        color = LEGACY_TO_JSON[lower];
        continue;
      }
      if (lower === '§l') {
        value = true;
        continue;
      }
      if (lower === '§o') {
        value2 = true;
        continue;
      }
      if (lower === '§r') {
        color = 'white';
        value = false;
        value2 = false;
        continue;
      }
    } else {
      const value4 = { text, color };
      if (value) {
        value4.bold = true;
      }
      if (value2) {
        value4.italic = true;
      }
      extra.push(value4);
    }
  }
  return { text: '', extra };
}
function getPingJson(arg) {
  if (!Number.isFinite(arg)) {
    return { color: 'gray', text: '...' };
  }
  if (arg <= 100) {
    return { color: 'green', text: `${arg}` };
  }
  if (arg <= 150) {
    return { color: 'dark_green', text: `${arg}` };
  }
  if (arg <= 200) {
    return { color: 'gold', text: `${arg}` };
  }
  if (arg <= 250) {
    return { color: 'red', text: `${arg}` };
  }
  return { color: 'dark_red', text: `${arg}` };
}
function getFkdrJson(arg) {
  const float = parseFloat(arg);
  let color = 'gray';
  if (float > 1000) {
    color = 'dark_purple';
  } else if (float > 100) {
    color = 'dark_red';
  } else if (float > 10) {
    color = 'red';
  } else if (float > 5) {
    color = 'gold';
  } else if (float > 2.4) {
    color = 'yellow';
  } else if (float > 1.4) {
    color = 'white';
  }
  return { color, text: arg.toFixed(2) };
}
function getBwdScoreColor(arg) {
  const float = parseFloat(arg);
  if (float > 100) {
    return '§5' + arg.toFixed(2);
  }
  if (float > 50) {
    return '§4' + arg.toFixed(2);
  }
  if (float > 25) {
    return '§c' + arg.toFixed(2);
  }
  if (float > 10) {
    return '§6' + arg.toFixed(2);
  }
  if (float > 5) {
    return '§e' + arg.toFixed(2);
  }
  if (float > 2.4) {
    return '§f' + arg.toFixed(2);
  }
  return '§7' + arg.toFixed(2);
}
function mcCodeToJsonColor(arg) {
  if (typeof arg === 'string' && arg.startsWith('§')) {
    const value = {
      '§0': 'black',
      '§1': 'dark_blue',
      '§2': 'dark_green',
      '§3': 'dark_aqua',
      '§4': 'dark_red',
      '§5': 'dark_purple',
      '§6': 'gold',
      '§7': 'gray',
      '§8': 'dark_gray',
      '§9': 'blue',
      '§a': 'green',
      '§b': 'aqua',
      '§c': 'red',
      '§d': 'light_purple',
      '§e': 'yellow',
      '§f': 'white',
    };
    return value[arg.slice(0, 2)] || 'gray';
  }
  const value2 = [
    'black',
    'dark_blue',
    'dark_green',
    'dark_aqua',
    'dark_red',
    'dark_purple',
    'gold',
    'gray',
    'dark_gray',
    'blue',
    'green',
    'aqua',
    'red',
    'light_purple',
    'yellow',
    'white',
  ];
  if (value2.includes(arg)) {
    return arg;
  }
  return 'gray';
}
module.exports = {
  LEGACY_TO_JSON,
  getNameJson,
  getPrestigeJson,
  getPingJson,
  getFkdrJson,
  getBwdScoreColor,
  mcCodeToJsonColor,
};
