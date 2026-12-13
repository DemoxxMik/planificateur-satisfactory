// @ts-check
// Pont entre la page et le processus principal : seules ces fonctions sont offertes à la page,
// sous `window.bureau` (type ApiBureau dans src/fichiers/bureau.ts). Aucun accès direct à Node.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bureau', {
  dossier: ipcRenderer.sendSync('dossier:chemin'),
  lireDossier: () => ipcRenderer.sendSync('dossier:lire'),
  ecrireDossier: (/** @type {unknown} */ d) => ipcRenderer.sendSync('dossier:ecrire', d),
  enregistrerFichier: (/** @type {string} */ nomPropose, /** @type {string} */ contenu) =>
    ipcRenderer.invoke('fichier:enregistrer', nomPropose, contenu),
  ouvrirFichier: () => ipcRenderer.invoke('fichier:ouvrir'),
});
