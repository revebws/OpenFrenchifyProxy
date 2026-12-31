let joinCount = 0;
let quitCount = 0;
let joinTimeout = null;
let quitTimeout = null;
module.exports = { handleJoinLine, handleQuitLine };
function handleJoinLine(arg, localClient, arg2) {
  const trimmed = arg.replace(/\s+/g, ' ').trim();
  const match = trimmed.match(/(.+?) ?has joined \((\d+)\/(\d+)\)!/i);
  if (!match) {
    return;
  }
  const value = match[1];
  joinCount++;
  if (joinTimeout) {
    clearTimeout(joinTimeout);
  }
  joinTimeout = setTimeout(() => {
    if (joinCount > 1) {
      localClient.write('chat', {
        message: JSON.stringify({ text: `§7[§1Fre§fnch§cify§7] §7Party of §c${joinCount} §7joined.` }),
        position: 0,
      });
    }
    joinCount = 0;
    joinTimeout = null;
  }, 200);
}
function handleQuitLine(arg, localClient, arg2) {
  const trimmed = arg.replace(/\s+/g, ' ').trim();
  const match = trimmed.match(/(.+?) ?has quit!/i);
  if (!match) {
    return;
  }
  const value = match[1];
  quitCount++;
  if (quitTimeout) {
    clearTimeout(quitTimeout);
  }
  quitTimeout = setTimeout(() => {
    if (quitCount > 1) {
      localClient.write('chat', {
        message: JSON.stringify({ text: `§7[§1Fre§fnch§cify§7] §7Party of §c${quitCount} §7quit.` }),
        position: 0,
      });
    }
    quitCount = 0;
    quitTimeout = null;
  }, 200);
}
