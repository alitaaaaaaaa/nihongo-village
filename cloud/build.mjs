import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { extname } from 'node:path';

// Bundle only game resources into the Sites worker. The same dist/ remains
// playable directly from disk and on a plain static server.
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.m4a': 'audio/mp4'
};
const assets = {};
for (const dir of ['', 'audio/', 'kana-audio/']) {
  for (const file of readdirSync('dist/' + dir, {withFileTypes:true})) {
    const type = types[extname(file.name)];
    if (!file.isFile() || !type) continue;
    const path = dir + file.name;
    assets['/' + path.normalize('NFC')] = [type, readFileSync('dist/' + path, 'base64')];
  }
}
const worker = readFileSync('cloud/worker.mjs', 'utf8');
mkdirSync('dist/server', {recursive:true});
writeFileSync('dist/server/index.js', 'const gameAssets = ' + JSON.stringify(assets) + ';\n' + worker);
console.log('Bundled', Object.keys(assets).length, 'game assets');
