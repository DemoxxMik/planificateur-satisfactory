# Plan de construction de l'outil (validé le 13/12/2026)

Choix techniques : application web React + TypeScript, éditeur nodal avec une bibliothèque de nœuds (React Flow), testée dans le navigateur pendant le développement, emballée en application de bureau Windows (Electron) à la fin.
Claude écrit le code ; Mikael le reprend dans VS Code avec Claude : chaque étape fournit un CLAUDE.md à jour et un fichier de prompt.
Le code est livré en dossier dans les fichiers du projet (pas de dépôt GitHub). Une conversation (fil) par étape.

1. Préparer le projet pour VS Code : structure React + TypeScript, CLAUDE.md, docs/ (cahier des charges, données), un prompt par étape suivante. Dossier : /mnt/project-files/outil-satisfactory/
2. Éditeur de schéma (étape 2 du cahier des charges) : nœuds, liens convoyeur/tuyau, débits, sauvegarde et export. À tester en jeu.
3. Consommations et liaisons entre usines (étapes 3 et 4 du cahier) : électricité, manques, liens saturés, import de l'usine de l'autre joueur.
4. Plan au sol (étape 5 du cahier) et emballage en application de bureau (.exe). À prévoir : calcul automatique des fondations nécessaires au sol.
