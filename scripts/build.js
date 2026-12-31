// Builds the application with pkg and prepares a ready-to-use folder per platform:
//   node scripts/build.js [windows] [macos] [linux]   (no argument: all three)
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TARGETS = {
  windows: { target: 'node18-win-x64', file: 'Frenchify4.0.exe' },
  macos: { target: 'node18-macos-x64', file: 'Frenchify4.0-macos' },
  linux: { target: 'node18-linux-x64', file: 'Frenchify4.0-linux' },
};

const root = path.join(__dirname, '..');
const requested = process.argv.slice(2);
const platforms = requested.length ? requested : Object.keys(TARGETS);
const unknown = platforms.filter((name) => !Object.hasOwn(TARGETS, name));
if (unknown.length) {
  console.error(`Unknown platform: ${unknown.join(', ')} (choices: ${Object.keys(TARGETS).join(', ')})`);
  process.exit(1);
}

const pkg = require.resolve('pkg/lib-es5/bin.js');
for (const name of platforms) {
  const { target, file } = TARGETS[name];
  const out = path.join(root, 'dist', name);
  fs.mkdirSync(path.join(out, 'config'), { recursive: true });

  console.log(`\n== ${name} (${target})`);
  const args = [pkg, path.join(root, 'src', 'index.js'), '--target', target, '--output', path.join(out, file)];
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) {
    console.error(`Build failed for ${name}`);
    process.exit(result.status || 1);
  }

  // The application reads these files from the current folder. Only the template without API keys is copied.
  const config = path.join(out, 'config.json');
  if (!fs.existsSync(config)) fs.copyFileSync(path.join(root, 'config.example.json'), config);
  fs.copyFileSync(path.join(root, 'favicon.png'), path.join(out, 'favicon.png'));
  fs.copyFileSync(path.join(root, 'config', 'known-nicks.json'), path.join(out, 'config', 'known-nicks.json'));
  console.log(`-> ${path.relative(root, path.join(out, file))}`);
}
