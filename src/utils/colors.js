const color = function (arg) {
  return arg.replace(/&/g, '§');
};
const getFkdrColor2 = function getFkdrColor(arg) {
  const float = parseFloat(arg);
  if (float > 1000) {
    return '§5' + arg;
  }
  if (float > 100) {
    return '§4' + arg;
  }
  if (float > 10) {
    return '§c' + arg;
  }
  if (float > 5) {
    return '§6' + arg;
  }
  if (float > 2.4) {
    return '§e' + arg;
  }
  if (float > 1.4) {
    return '§f' + arg;
  }
  return '§7' + arg;
};
const getKdrColor2 = function getKdrColor(arg) {
  const float = parseFloat(arg);
  if (float > 10) {
    return '§5';
  }
  if (float > 5) {
    return '§4';
  }
  if (float > 3.5) {
    return '§6';
  }
  if (float > 2.5) {
    return '§e';
  }
  if (float > 1.5) {
    return '§2';
  }
  if (float > 0.5) {
    return '§f';
  }
  return '§7';
};
const getWlrColor2 = function getWlrColor(arg) {
  const float = parseFloat(arg);
  if (float > 10) {
    return '§5';
  }
  if (float > 5) {
    return '§4';
  }
  if (float > 3) {
    return '§6';
  }
  if (float > 1) {
    return '§e';
  }
  if (float > 0.5) {
    return '§2';
  }
  if (float > 0.3) {
    return '§f';
  }
  return '§7';
};
const getDuelKdrColor2 = function getDuelKdrColor(arg) {
  const float = parseFloat(arg);
  if (float > 50) {
    return '§5';
  }
  if (float > 25) {
    return '§d';
  }
  if (float > 10) {
    return '§4';
  }
  if (float > 5) {
    return '§6';
  }
  if (float > 3.5) {
    return '§e';
  }
  if (float > 2) {
    return '§2';
  }
  if (float > 0.5) {
    return '§f';
  }
  return '§7';
};
const getDuelWlrColor2 = function getDuelWlrColor(arg) {
  const float = parseFloat(arg);
  if (float > 50) {
    return '§5';
  }
  if (float > 25) {
    return '§d';
  }
  if (float > 10) {
    return '§4';
  }
  if (float > 5) {
    return '§6';
  }
  if (float > 3.5) {
    return '§e';
  }
  if (float > 2) {
    return '§2';
  }
  if (float > 0.5) {
    return '§f';
  }
  return '§7';
};
const getDuelWinsColor2 = function getDuelWinsColor(arg) {
  if (arg > 100000) {
    return '§5';
  }
  if (arg > 50000) {
    return '§d';
  }
  if (arg > 25000) {
    return '§4';
  }
  if (arg > 10000) {
    return '§c';
  }
  if (arg > 5000) {
    return '§6';
  }
  if (arg > 2500) {
    return '§e';
  }
  if (arg > 1000) {
    return '§2';
  }
  if (arg > 500) {
    return '§f';
  }
  return '§7';
};
const getPrestigeColor2 = function getPrestigeColor(arg) {
  arg = Math.floor(arg);
  const value = Math.floor(arg / 100) * 100;
  const padStartResult = arg.toString().padStart(4, '0');
  let value2;
  switch (value) {
    case 0:
      return `§7[${arg}✫]`;
    case 100:
      return `§f[${arg}✫]`;
    case 200:
      return `§6[${arg}✫]`;
    case 300:
      return `§b[${arg}✫]`;
    case 400:
      return `§2[${arg}✫]`;
    case 500:
      return `§3[${arg}✫]`;
    case 600:
      return `§4[${arg}✫]`;
    case 700:
      return `§d[${arg}✫]`;
    case 800:
      return `§9[${arg}✫]`;
    case 900:
      return `§5[${arg}✫]`;
    case 1000:
      return `§c[§6${padStartResult[0]}§e${padStartResult[1]}§a${padStartResult[2]}§b${padStartResult[3]}§d✫§5]`;
    case 1100:
      return `§7[§f${arg}§7✪]`;
    case 1200:
      return `§7[§e${arg}§6✪§7]`;
    case 1300:
      return `§7[§b${arg}§3✪§7]`;
    case 1400:
      return `§7[§a${arg}§2✪§7]`;
    case 1500:
      return `§7[§3${arg}§9✪§7]`;
    case 1600:
      return `§7[§c${arg}§4✪§7]`;
    case 1700:
      return `§7[§d${arg}§5✪§7]`;
    case 1800:
      return `§7[§9${arg}§1✪§7]`;
    case 1900:
      return `§7[§5${arg}§8✪§7]`;
    case 2000:
      return `§8[§7${padStartResult[0]}§f${padStartResult[1]}${padStartResult[2]}§7${padStartResult[3]}✪§8]`;
    case 2100:
      return `§f[${padStartResult[0]}§e${padStartResult[1]}${padStartResult[2]}§6${padStartResult[3]}§l⚝§r§6]`;
    case 2200:
      return `§6[${padStartResult[0]}§f${padStartResult[1]}${padStartResult[2]}§b${padStartResult[3]}§3§l⚝§r§3]`;
    case 2300:
      return `§5[${padStartResult[0]}§d${padStartResult[1]}${padStartResult[2]}§6${padStartResult[3]}§e§l⚝§r§e]`;
    case 2400:
      return `§b[${padStartResult[0]}§f${padStartResult[1]}${padStartResult[2]}§7${padStartResult[3]}§l⚝§r§8]`;
    case 2500:
      return `§f[${padStartResult[0]}§a${padStartResult[1]}${padStartResult[2]}§2${padStartResult[3]}§l⚝§r§2]`;
    case 2600:
      return `§4[${padStartResult[0]}§c${padStartResult[1]}${padStartResult[2]}§d${padStartResult[3]}§l⚝§r§d]`;
    case 2700:
      return `§e[${padStartResult[0]}§f${padStartResult[1]}${padStartResult[2]}§8${padStartResult[3]}§l⚝§r§8]`;
    case 2800:
      return `§a[${padStartResult[0]}§2${padStartResult[1]}${padStartResult[2]}§6${padStartResult[3]}§l⚝§r§e]`;
    case 2900:
      return `§b[${padStartResult[0]}§3${padStartResult[1]}${padStartResult[2]}§9${padStartResult[3]}§l⚝§r§1]`;
    case 3000:
      return `§e[${padStartResult[0]}§6${padStartResult[1]}${padStartResult[2]}§c${padStartResult[3]}§l⚝§r§4]`;
    case 3100:
      return `§9[${padStartResult[0]}§2${padStartResult[1]}${padStartResult[2]}§6${padStartResult[3]}§l✥§r§e]`;
    case 3200:
      return `§c[§4${padStartResult[0]}§7${padStartResult[1]}${padStartResult[2]}§4${padStartResult[3]}§c§l✥§r§c]`;
    case 3300:
      return `§9[${padStartResult[0]}${padStartResult[1]}§d${padStartResult[2]}§c${padStartResult[3]}§l✥§r§4]`;
    case 3400:
      return `§2[§a${padStartResult[0]}§d${padStartResult[1]}${padStartResult[2]}§5${padStartResult[3]}§l✥§r§2]`;
    case 3500:
      return `§c[§4${padStartResult[0]}${padStartResult[1]}${padStartResult[2]}§2${padStartResult[3]}§a§l✥§r§a]`;
    case 3600:
      return `§a[${padStartResult[0]}${padStartResult[1]}§b${padStartResult[2]}§9${padStartResult[3]}§l✥§r§1]`;
    case 3700:
      return `§4[§c${padStartResult[0]}${padStartResult[1]}${padStartResult[2]}§b${padStartResult[3]}§3§l✥§r§3]`;
    case 3800:
      return `§1[§9${padStartResult[0]}§3${padStartResult[1]}§b${padStartResult[2]}${padStartResult[3]}§d§l✥§r§1]`;
    case 3900:
      return `§c[§a${padStartResult[0]}${padStartResult[1]}${padStartResult[2]}§3${padStartResult[3]}§9§l✥§r§9]`;
    case 4000:
      return `§5[§c${padStartResult[0]}${padStartResult[1]}${padStartResult[2]}§6${padStartResult[3]}§l✥§r§e]`;
    case 4100:
      return `§e[§6${padStartResult[0]}${padStartResult[1]}${padStartResult[2]}§d${padStartResult[3]}§l✥§r§5]`;
    case 4200:
      return `§1[§9${padStartResult[0]}§3${padStartResult[1]}${padStartResult[2]}§b${padStartResult[3]}§7§l✥§r§7]`;
    case 4300:
      return `§0[§5${padStartResult[0]}§8${padStartResult[1]}${padStartResult[2]}§5${padStartResult[3]}§l✥§r§0]`;
    case 4400:
      return `§2[§a${padStartResult[0]}§e${padStartResult[1]}${padStartResult[2]}§5${padStartResult[3]}§l✥§r§d]`;
    case 4500:
      return `§f[§b${padStartResult[0]}${padStartResult[1]}${padStartResult[2]}§2${padStartResult[3]}§l✥§r§2]`;
    case 4600:
      return `§2[§b${padStartResult[0]}§e${padStartResult[1]}${padStartResult[2]}§6${padStartResult[3]}§l✥§r§5]`;
    case 4700:
      return `§f[§c${padStartResult[0]}${padStartResult[1]}${padStartResult[2]}§9${padStartResult[3]}§1§l✥§r§9]`;
    case 4800:
      return `§5[§c${padStartResult[0]}§6${padStartResult[1]}§e${padStartResult[2]}${padStartResult[3]}§b§l✥§r§3]`;
    case 4900:
      return `§2[§a${padStartResult[0]}§f${padStartResult[1]}${padStartResult[2]}§a${padStartResult[3]}§l✥§r§2]`;
    case 5000:
      return `§4[§5${padStartResult[0]}§9${padStartResult[1]}${padStartResult[2]}${padStartResult[3]}§1§l✥§r§0]`;
    default:
      return `§4[§5${padStartResult[0]}§9${padStartResult[1]}${padStartResult[2]}${padStartResult[3]}§1§l✥§r§0]`;
  }
};
const getPingColor2 = function getPingColor(arg) {
  if (arg <= 100) {
    return '§a';
  }
  if (arg <= 150) {
    return '§2';
  }
  if (arg <= 200) {
    return '§6';
  }
  if (arg <= 250) {
    return '§c';
  }
  return '§4';
};
const getColorFromTeamColor2 = function getColorFromTeamColor(arg) {
  return (
    {
      black: '§0',
      dark_blue: '§1',
      dark_green: '§2',
      dark_aqua: '§3',
      dark_red: '§4',
      dark_purple: '§5',
      gold: '§6',
      gray: '§7',
      dark_gray: '§8',
      blue: '§9',
      green: '§a',
      aqua: '§b',
      red: '§c',
      light_purple: '§d',
      yellow: '§e',
      white: '§f',
      reset: '§r',
    }[arg] || '§f'
  );
};
module.exports = {
  color,
  getFkdrColor: getFkdrColor2,
  getKdrColor: getKdrColor2,
  getWlrColor: getWlrColor2,
  getDuelKdrColor: getDuelKdrColor2,
  getDuelWlrColor: getDuelWlrColor2,
  getDuelWinsColor: getDuelWinsColor2,
  getPrestigeColor: getPrestigeColor2,
  getPingColor: getPingColor2,
  getColorFromTeamColor: getColorFromTeamColor2,
};
