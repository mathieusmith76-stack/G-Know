// Petit serveur local pour voir la page : node scripts/serveur.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(fileURLToPath(new URL('../docs', import.meta.url)));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

createServer(async (requete, reponse) => {
  try {
    const demande = decodeURIComponent(new URL(requete.url, 'http://localhost').pathname);
    const fichier = join(racine, demande === '/' ? 'index.html' : demande);
    if (!fichier.startsWith(racine + sep)) throw new Error('hors du dossier');
    const contenu = await readFile(fichier);
    reponse.writeHead(200, { 'content-type': types[extname(fichier)] ?? 'application/octet-stream' });
    reponse.end(contenu);
  } catch {
    reponse.writeHead(404).end('Introuvable');
  }
}).listen(4173, '127.0.0.1', () => console.log('http://localhost:4173'));
