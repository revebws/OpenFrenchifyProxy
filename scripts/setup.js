// Creates config.json from the template, never overwriting an existing file.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const target = path.join(root, 'config.json');

if (fs.existsSync(target)) {
  console.log('config.json already exists, nothing to do.');
} else {
  fs.copyFileSync(path.join(root, 'config.example.json'), target);
  console.log('config.json created. Add your API keys to it.');
}
