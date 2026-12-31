function safeString(value, value2 = 'Unknown') {
  if (value === null || value === undefined) {
    return value2;
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  if (typeof value === 'number') {
    return String(value);
  }
  return value2;
}
function expToStars(arg) {
  if (typeof arg !== 'number' || isNaN(arg) || arg < 0) {
    console.warn(`[expToStars] Invalid value: ${arg}`);
    return 0;
  }
  const value2 = Math.floor(arg / 487000) * 100;
  const value3 = arg % 487000;
  const value4 = [
    [7000, 4, 5000],
    [3500, 3, 3500],
    [1500, 2, 2000],
    [500, 1, 1000],
    [0, 0, 500],
  ];
  for (const [value5, value6, value7] of value4) {
    if (value3 >= value5) {
      return value2 + value6 + (value3 - value5) / value7;
    }
  }
  return 0;
}
module.exports = { safeString, expToStars };
