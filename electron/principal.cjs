// @ts-check
// Processus principal de l'application de bureau (Electron).
// - Ouvre la fenêtre : serveur Vite en développement (variable URL_DEV, voir lancer-dev.mjs),
//   version construite (dist/index.html) sinon.
// - Range la sauvegarde dans Documents\Plans Satisfactory (découpage fait par src/fichiers/bureau.ts).
// - Boîtes de dialogue natives pour l'export et l'import des fichiers d'usine.
// La page n'a aucun accès direct à Node : elle passe par preload.cjs (contextIsolation, sandbox).
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const URL_DEV = process.env.URL_DEV;
const NOM_DOSSIER = 'Plans Satisfactory';

/** Dossier de sauvegarde, créé au besoin. */
function dossierSauvegarde() {
  const dossier = path.join(app.getPath('documents'), NOM_DOSSIER);
  fs.mkdirSync(path.join(dossier, 'usines'), { recursive: true });
  return dossier;
}

/** Un identifiant d'usine sert de nom de fichier : rien qui puisse sortir du dossier. */
function idValide(/** @type {unknown} */ id) {
  return typeof id === 'string' && id.length > 0 && id.length <= 200 && !/[\\/:*?"<>|\0]/.test(id) && !id.startsWith('.');
}

/** Écrit un fichier sans risque de le laisser à moitié écrit (fichier temporaire puis renommage). */
function ecrireSansCoupure(/** @type {string} */ chemin, /** @type {string} */ texte) {
  const temporaire = `${chemin}.tmp`;
  fs.writeFileSync(temporaire, texte, 'utf8');
  fs.renameSync(temporaire, chemin);
}

/**
 * Dernier contenu connu de chaque fichier d'usine (lu ou écrit) : on n'écrit que ce qui change,
 * et on ne supprime que les fichiers lus ou écrits par l'application (jamais un fichier illisible).
 * @type {Map<string, string>}
 */
const connus = new Map();
/** @type {string | null} */
let indexConnu = null;

function lireDossier() {
  const dossier = dossierSauvegarde();
  const cheminIndex = path.join(dossier, 'bibliotheque.json');
  const index = fs.existsSync(cheminIndex) ? fs.readFileSync(cheminIndex, 'utf8') : null;
  indexConnu = index;
  /** @type {Record<string, string>} */
  const usines = {};
  const dossierUsines = path.join(dossier, 'usines');
  for (const nom of fs.readdirSync(dossierUsines)) {
    if (!nom.toLowerCase().endsWith('.json')) continue;
    const id = nom.slice(0, -'.json'.length);
    if (!idValide(id)) continue;
    const texte = fs.readFileSync(path.join(dossierUsines, nom), 'utf8');
    try {
      JSON.parse(texte);
    } catch {
      continue;
    }
    usines[id] = texte;
    connus.set(id, texte);
  }
  return { index, usines };
}

function ecrireDossier(/** @type {{ index: unknown, usines: unknown }} */ d) {
  if (typeof d?.index !== 'string' || typeof d.usines !== 'object' || d.usines === null) {
    return 'Données à enregistrer invalides.';
  }
  const dossier = dossierSauvegarde();
  const dossierUsines = path.join(dossier, 'usines');
  /** @type {Record<string, unknown>} */
  const usines = /** @type {Record<string, unknown>} */ (d.usines);
  for (const [id, texte] of Object.entries(usines)) {
    if (!idValide(id) || typeof texte !== 'string') continue;
    if (connus.get(id) === texte) continue;
    ecrireSansCoupure(path.join(dossierUsines, `${id}.json`), texte);
    connus.set(id, texte);
  }
  for (const id of connus.keys()) {
    if (id in usines) continue;
    fs.rmSync(path.join(dossierUsines, `${id}.json`), { force: true });
    connus.delete(id);
  }
  if (d.index !== indexConnu) {
    ecrireSansCoupure(path.join(dossier, 'bibliotheque.json'), d.index);
    indexConnu = d.index;
  }
  return null;
}

/** Dossier proposé par les boîtes de dialogue : le dernier utilisé, sinon Plans Satisfactory\Exports. */
let dernierDossier = '';
function dossierPropose() {
  if (dernierDossier) return dernierDossier;
  const exports = path.join(dossierSauvegarde(), 'Exports');
  fs.mkdirSync(exports, { recursive: true });
  return exports;
}

const FILTRES = [{ name: "Fichier d'usine", extensions: ['json'] }];

function installerEchanges() {
  // Appels synchrones : la sauvegarde doit être finie avant la fermeture de la fenêtre.
  ipcMain.on('dossier:lire', (e) => {
    try {
      e.returnValue = lireDossier();
    } catch {
      e.returnValue = { index: null, usines: {} };
    }
  });
  ipcMain.on('dossier:ecrire', (e, d) => {
    try {
      e.returnValue = ecrireDossier(d);
    } catch (erreur) {
      e.returnValue = String(erreur);
    }
  });
  ipcMain.on('dossier:chemin', (e) => {
    e.returnValue = path.join(app.getPath('documents'), NOM_DOSSIER);
  });

  ipcMain.handle('fichier:enregistrer', async (e, nomPropose, contenu) => {
    if (typeof nomPropose !== 'string' || typeof contenu !== 'string') return { erreur: 'Données invalides.' };
    const fenetre = BrowserWindow.fromWebContents(e.sender);
    const options = {
      title: "Exporter l'usine",
      defaultPath: path.join(dossierPropose(), path.basename(nomPropose)),
      filters: FILTRES,
    };
    const r = fenetre ? await dialog.showSaveDialog(fenetre, options) : await dialog.showSaveDialog(options);
    if (r.canceled || !r.filePath) return null;
    try {
      fs.writeFileSync(r.filePath, contenu, 'utf8');
      dernierDossier = path.dirname(r.filePath);
      return { chemin: r.filePath };
    } catch (erreur) {
      return { erreur: String(erreur) };
    }
  });

  ipcMain.handle('fichier:ouvrir', async (e) => {
    const fenetre = BrowserWindow.fromWebContents(e.sender);
    /** @type {Electron.OpenDialogOptions} */
    const options = { title: "Importer un fichier d'usine", defaultPath: dossierPropose(), filters: FILTRES, properties: ['openFile'] };
    const r = fenetre ? await dialog.showOpenDialog(fenetre, options) : await dialog.showOpenDialog(options);
    const chemin = r.filePaths[0];
    if (r.canceled || !chemin) return null;
    dernierDossier = path.dirname(chemin);
    return fs.readFileSync(chemin, 'utf8');
  });
}

function creerFenetre() {
  const fenetre = new BrowserWindow({
    width: 1400,
    height: 900,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#1d1f23',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  fenetre.once('ready-to-show', () => {
    fenetre.maximize();
    fenetre.show();
  });

  // Pas de navigation hors de l'outil ; les liens externes s'ouvrent dans le navigateur.
  fenetre.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  fenetre.webContents.on('will-navigate', (e) => e.preventDefault());

  if (URL_DEV) void fenetre.loadURL(URL_DEV);
  else void fenetre.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

// Une seule fenêtre à la fois : deux exemplaires écriraient les mêmes fichiers.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const fenetre = BrowserWindow.getAllWindows()[0];
    if (fenetre) {
      if (fenetre.isMinimized()) fenetre.restore();
      fenetre.focus();
    }
  });
  void app.whenReady().then(() => {
    installerEchanges();
    creerFenetre();
  });
  app.on('window-all-closed', () => app.quit());
}
