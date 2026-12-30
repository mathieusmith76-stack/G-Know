import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const docs = new URL('../docs/', import.meta.url);
const lire = (f) => readFileSync(new URL(f, docs), 'utf8');
const gardes = [...lire('sw.js').match(/const FICHIERS = \[([^\]]+)\]/)[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]);

test('tout ce que la copie hors ligne demande existe', () => {
  // Un seul fichier absent empêcherait toute la lecture hors ligne.
  for (const f of gardes) assert.ok(existsSync(new URL(f || 'index.html', docs)), f);
});

test('la copie hors ligne contient tout ce que la page charge', () => {
  const modules = readdirSync(docs).filter((f) => f.endsWith('.mjs'));
  const lies = [...lire('index.html').matchAll(/(?:href|src)="\.\/([^"?]+)[^"]*"/g)].map((m) => m[1]);
  for (const f of [...modules, ...lies, 'edition.json']) assert.ok(gardes.includes(f), f);
});

test('les icônes du manifeste existent et ont la taille annoncée', () => {
  for (const { src, sizes } of JSON.parse(lire('manifest.webmanifest')).icons) {
    const png = readFileSync(new URL(src, docs));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
});
