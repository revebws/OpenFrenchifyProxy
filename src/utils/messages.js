function sendStyledToggle(arg, arg2, arg3) {
  arg.write('chat', {
    message: JSON.stringify({ text: `§7[§1Fre§fnch§cify§7] §f${arg2}: ${arg3 ? '§aON' : '§cOFF'}` }),
    position: 0,
  });
  arg.write('named_sound_effect', {
    soundName: 'random.click',
    soundCategory: 0,
    x: 0,
    y: 0,
    z: 0,
    volume: 10,
    pitch: 63,
  });
}
function sendStyledInfo(value, value2, value3, value4 = 'a') {
  value.write('chat', {
    message: JSON.stringify({ text: `§7[§1Fre§fnch§cify§7] §f${value2}: §${value4}${value3}` }),
    position: 0,
  });
}
function sendStyledError(arg, arg2) {
  arg.write('chat', { message: JSON.stringify({ text: `§7[§1Fre§fnch§cify§7] §c${arg2}` }), position: 0 });
}
function setApiKey(arg, arg2, arg3, value, arg4, arg5, arg6) {
  if (!value) {
    sendStyledError(arg, `No ${arg2} key provided`);
    return;
  }
  arg4[arg3] = value;
  if (arg6) {
    arg6.value = value;
  }
  arg5();
  sendStyledInfo(arg, `${arg2} Key`, 'Saved', 'a');
}
module.exports = { sendStyledToggle, sendStyledInfo, sendStyledError, setApiKey };
