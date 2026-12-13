// @ts-check
// `npm run bureau` : lance le serveur Vite (rechargement automatique), puis l'application
// Electron qui l'affiche. Fermer la fenêtre arrête aussi le serveur.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const racine = fileURLToPath(new URL('..', import.meta.url));
/** Chemin de electron.exe (le paquet electron l'exporte). */
const electron = /** @type {string} */ (createRequire(import.meta.url)('electron'));

const serveur = await createServer({ root: racine });
await serveur.listen();
const url = serveur.resolvedUrls?.local[0];
if (!url) throw new Error('Le serveur Vite ne donne pas son adresse.');
console.log(`Serveur Vite : ${url}`);

/** @type {NodeJS.ProcessEnv} */
const env = { ...process.env, URL_DEV: url };
// Lancé depuis un outil fait avec Electron (VS Code…), cette variable ferait démarrer Electron comme Node.
delete env.ELECTRON_RUN_AS_NODE;

const appli = spawn(electron, [racine], { stdio: 'inherit', env });
appli.on('close', async (code) => {
  await serveur.close();
  process.exit(code ?? 0);
});
