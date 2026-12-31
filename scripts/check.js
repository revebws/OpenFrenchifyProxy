// Checks the syntax of all source files.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function list(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return list(file);
    return file.endsWith('.js') ? [file] : [];
  });
}

const root = path.join(__dirname, '..');
const files = [...list(path.join(root, 'src')), ...list(path.join(root, 'scripts'))];
const failed = files.filter(
  (file) => spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' }).status !== 0
);
console.log(`${files.length - failed.length}/${files.length} valid files`);
process.exit(failed.length ? 1 : 0);
