# Utiliser l'éditeur d'usines

## Lancer l'outil

**Application de bureau (usage normal)** : double-cliquez sur `Planificateur-Satisfactory.exe`. C'est un exe **portable** : un seul fichier, rien à installer, il peut être rangé n'importe où (Bureau, clé USB…). Le démarrage prend quelques secondes (l'exe se décompresse à chaque lancement).

**Dans le navigateur (développement)** : dans un terminal ouvert dans le dossier du projet, tapez `npm run dev`, puis ouvrez http://localhost:5173. Pour arrêter, Ctrl+C dans le terminal. `npm run bureau` fait la même chose mais dans la fenêtre de l'application (avec rechargement automatique), et enregistre déjà dans le dossier des Documents.

### Construire l'exe

Sur le PC qui a le projet (Node.js installé, `npm install` déjà fait) :

1. Dans un terminal ouvert dans le dossier du projet, tapez `npm run installateur`. La première fois, il télécharge quelques outils (une connexion internet est nécessaire), puis il compte une à deux minutes.
2. Le fichier obtenu est `release\Planificateur-Satisfactory.exe` (environ 98 Mo ; seules les langues français et anglais de Chromium sont gardées pour rester sous la limite de 100 Mo de GitHub). Les autres éléments de `release\` ne servent pas.

### Publier une version sur GitHub

Le code est sur https://github.com/DemoxxMik/planificateur-satisfactory et l'exe est joint à une « Release » (page de téléchargement par version) :

1. Changez `version` dans `package.json` (par exemple `0.2.0`), puis `npm run installateur`.
2. Enregistrez et envoyez le code : `git commit -am "…"` puis `git push`.
3. Publiez l'exe : `gh release create v0.2.0 "release/Planificateur-Satisfactory.exe" --title "Version 0.2.0" --notes "Ce qui change…"`.

### Installer sur les deux PC

1. Téléchargez l'exe : https://github.com/DemoxxMik/planificateur-satisfactory/releases/latest/download/Planificateur-Satisfactory.exe (toujours la dernière version ; si le dépôt est privé, l'autre joueur doit avoir un compte GitHub ajouté comme collaborateur). On peut aussi le copier par clé USB, Discord… L'autre joueur n'a besoin ni de Node.js ni du projet.
2. Au premier lancement, Windows SmartScreen peut afficher « Windows a protégé votre ordinateur » : l'exe n'est pas signé. Cliquez sur **Informations complémentaires**, puis **Exécuter quand même**. Un antivirus peut aussi demander confirmation.
3. Pour une nouvelle version de l'outil : publiez-la (ci-dessus), puis retéléchargez l'exe avec le même lien et remplacez l'ancien sur les deux PC. Les usines ne sont pas dans l'exe et restent en place. Les deux joueurs doivent garder la même version (voir le format des fichiers plus bas).

### Où sont enregistrées les usines

Dans l'application, tout est enregistré automatiquement dans **Documents\Plans Satisfactory** :

- `usines\` : un fichier par usine, au même format qu'un export (on peut en copier un pour l'envoyer) ;
- `bibliotheque.json` : usine ouverte, ordre des usines, carte des usines (places, liaisons, usines des autres joueurs) ;
- `Exports\` : dossier proposé par défaut pour Exporter et Importer.

Pour sauvegarder tout son travail, il suffit de copier ce dossier. Un fichier d'usine déposé à la main dans `usines\` (application fermée) apparaît dans la liste au lancement suivant. L'application ne s'ouvre qu'une fois à la fois.

### Reprendre les usines faites dans le navigateur

L'application ne peut pas lire le stockage du navigateur (Chrome, Edge ou Firefox gardent leurs données à part). Au premier lancement, un message le rappelle. Pour reprendre vos usines :

1. Lancez l'outil dans le navigateur (`npm run dev`, http://localhost:5173).
2. Pour chaque usine : choisissez-la dans la liste, cliquez sur **Exporter**.
3. Dans l'application, cliquez sur **Importer** pour chaque fichier.
4. Les places des usines sur la carte et les liaisons entre elles sont à refaire ; les usines de l'autre joueur sont à réimporter depuis la carte.

## Poser des éléments

- **Panneau de gauche** : cliquez sur un élément pour le poser au centre de la vue. Le champ du haut filtre la liste.
- **Recherche rapide** : avec la souris sur le schéma, faites **Maj+A** (clavier AZERTY) ou **Maj+Q** (clavier QWERTY). Tapez quelques lettres, choisissez avec les flèches puis Entrée, ou cliquez. L'élément est posé sous la souris. Échap ferme la fenêtre.
- **Sélectionner plusieurs éléments** : maintenez **Ctrl** (ou Maj) et glissez sur le fond avec le bouton gauche pour tracer une fenêtre de sélection, comme dans AutoCAD :
  - **de gauche à droite** (fenêtre bleue, trait plein) : seuls les éléments **entièrement dedans** sont sélectionnés ;
  - **de droite à gauche** (fenêtre verte, pointillés) : les éléments **touchés** par la fenêtre le sont aussi.

  Les liens entre les éléments sélectionnés sont sélectionnés avec eux. Ctrl+clic sur un élément l'ajoute à la sélection ou l'en retire. Un clic sur le fond désélectionne tout.
- **Déplacer** : glissez un élément ; s'il fait partie de la sélection, toute la sélection suit.
- **Copier-coller** : Ctrl+C puis Ctrl+V. Les copies gardent leurs réglages, et les liens entre les éléments copiés sont copiés aussi.
- **Supprimer** : sélectionnez un ou plusieurs éléments ou liens, puis appuyez sur Suppr.

## Régler les éléments

- **Machine** : choisissez la recette et l'horloge (1 à 250 %). Vous pouvez aussi taper le débit voulu d'un objet, produit ou consommé : l'horloge s'ajuste. Chaque branchement affiche l'objet qu'il porte et son débit.
- **Foreuse ou extracteur** : choisissez le modèle, la ressource du gisement, la pureté (impur ×0,5, normal ×1, pur ×2) et l'horloge, ou tapez le débit voulu.
- **Générateur** : choisissez le carburant et l'horloge. Les branchements affichent le carburant, l'eau ou les déchets avec leur débit, et le nœud indique l'électricité produite. Un générateur dont le carburant n'est pas choisi ne compte pas dans le bilan.
- **Entrée d'usine / Sortie d'usine** (panneau de gauche, « Entrées et sorties d'usine ») : ce que l'usine reçoit d'une autre usine ou lui envoie. Choisissez le branchement (convoyeur ou tuyau), l'objet et le débit par minute. L'entrée d'usine alimente le schéma comme une foreuse ; la sortie d'usine prend au plus son débit. Ce sont elles qui apparaissent comme branchements de l'usine sur la carte.
- **Électricité** : chaque machine et extracteur réglé affiche l'électricité qu'il consomme à son horloge (MW à 100 % × horloge ^ 1,3219 : à 250 %, un constructeur consomme 13,4 MW au lieu de 4). Pour les machines à puissance variable (accélérateur de particules…), c'est la moyenne qui est affichée, avec la plage.

## Relier

- Tirez d'un branchement à un autre. Les convoyeurs sont orange et les tuyaux bleus : on ne relie jamais un convoyeur à un tuyau, et un lien va toujours d'une sortie (à droite) vers une entrée (à gauche). Chaque branchement ne prend qu'un lien.
- **Jonction de tuyaux** : ses 4 branchements n'ont pas de sens fixe. Le sens se fixe quand on y raccorde un tuyau ; la flèche du lien le montre.
- **Débrancher** : Alt+clic sur un lien ou sur un branchement, ou tirez le bout d'un lien et lâchez-le dans le vide. Lâché sur un autre branchement, le lien y est rebranché.

## Débits sur les liens

- L'étiquette de chaque lien montre son niveau (Mk.1 à Mk.6 pour les convoyeurs, Mk.1 ou Mk.2 pour les tuyaux) et le débit qui y passe. Changez le niveau dans l'étiquette ; les liens suivants de ce type prendront ce niveau.
- Survolez un lien pour voir le détail par objet et sa capacité.
- **Lien rouge en pointillé** : le lien est saturé, c'est lui qui bride le débit. Prenez un niveau supérieur, ou doublez le lien.
- Règles du calcul : un répartiteur partage à parts égales, et ce qu'une sortie ne peut pas prendre va aux autres. Un groupeur additionne ses entrées. Une machine ne prend que les objets de sa recette, au plus son débit à l'horloge choisie. Une machine dont une sortie n'est pas branchée s'arrête, comme en jeu. Un conteneur laisse passer ce qu'il reçoit, sans simulation du remplissage.

### Avertissements sur les nœuds

Un nœud qui ne tourne pas normalement a un **bord rouge** (à l'arrêt) ou **orange** (ralenti), et un encadré en bas qui dit pourquoi :
- **Ne reçoit pas de… / Manque de…** : un ingrédient de la recette n'arrive pas assez, même si rien n'était bloqué plus loin. La cause est **en amont**.
- **Reçoit …, qui n'est pas dans sa recette** : un mauvais objet arrive (par exemple du minerai sur un constructeur qui attend des lingots : il manque une fonderie).
- **Sortie … non branchée** : la machine (ou le répartiteur, le groupeur) n'a nulle part où envoyer ce qu'elle produit.
- **L'aval ne prend que…** : la machine pourrait tourner plus, mais plus loin quelque chose ne prend pas tout (une machine arrêtée ou ralentie). Suivez la chaîne vers l'aval jusqu'au nœud qui a un « Manque » ou une « Sortie non branchée » : c'est lui la cause.
- **Sortie limitée par le convoyeur** : le convoyeur (ou tuyau) de sortie est trop petit pour ce que le nœud produit. Prenez un niveau supérieur.
- Une foreuse qui extrait plus que ce que l'usine utilise est signalée en simple information : « Peut extraire 60 /min · l'usine en utilise 20 /min · 40 /min restent sur le gisement ». Ce n'est pas une erreur : les débits sont ceux du **régime établi**, une fois les convoyeurs et les réserves des machines remplis. En jeu, au démarrage, la foreuse sort à plein le temps que tout se remplisse, puis elle ne sort plus que ce que l'aval consomme.
- **L'amont partage son débit** : les entrées pourraient suffire, mais un répartiteur en amont donne une part aux autres branches.
- Sortie d'usine : **reçoit moins que prévu**.

## Bilan de l'usine

Le panneau de droite (repliable avec ») fait les totaux de l'usine :
- **Électricité** : consommée (avec sa plage s'il y a des machines à puissance variable), produite et solde. Un solde rouge signifie qu'il manque de l'électricité.
- **Ressources brutes extraites** par les foreuses et les pompes.
- **Gisements : utilisé / possible** : pour chaque ressource, ce que l'usine utilise vraiment (régime établi, d'après les débits des liens) sur ce que les foreuses et pompes peuvent extraire, et ce qui reste sur le gisement.
- **Objets** : pour chaque objet, ce qui est consommé, produit (extraction comprise) et le solde. Si l'usine a des entrées ou sorties d'usine, les colonnes « Reçu » et « Envoyé » s'ajoutent : solde = produit + reçu − consommé − envoyé. Un solde rouge est un manque, un solde vert un surplus.

Ce sont les valeurs aux horloges réglées : le bilan ne tient pas encore compte des machines ralenties par un manque d'entrée ou une sortie bloquée.

## Carte des usines

L'onglet **Carte des usines** (en haut à gauche, à côté de « Schéma ») montre toutes les usines : chaque usine est un nœud, avec ses entrées d'usine à gauche et ses sorties d'usine à droite.

- **Relier** : tirez d'une sortie vers l'entrée d'une autre usine. Il faut le même objet et le même type (convoyeur ou tuyau) ; chaque entrée et chaque sortie ne prend qu'une liaison. Si la liaison est refusée, la raison s'affiche dans le panneau de gauche.
- **Retirer une liaison** : sélectionnez-la puis Suppr, ou Alt+clic.
- L'étiquette d'une liaison montre le débit. **En rouge** : la sortie envoie moins que ce que l'entrée attend, ou la liaison ne compte plus (une des usines a été modifiée depuis, par exemple son objet a changé).
- Sur une usine, une entrée ou une sortie **en rouge** n'est pas reliée, ou pas assez servie.
- **Ouvrir le schéma** (sur le nœud, ou clic sur son nom dans le panneau de gauche) ouvre l'usine dans l'onglet Schéma.

### Usines de l'autre joueur

Dans le panneau de gauche, tapez le **nom du joueur** puis **Choisir le fichier .json…** : c'est le fichier qu'il a exporté avec le bouton Exporter. Son usine apparaît sur la carte, marquée de son nom, en **lecture seule** : on peut la relier à vos usines, mais pas la modifier. Quand il vous envoie une nouvelle version, réimportez-la avec le même nom de joueur : elle est mise à jour et ses liaisons restent. ✕ la retire de la carte.

### Bilan global

Le panneau de droite de la carte additionne toutes les usines de la carte :
- l'électricité consommée et produite par toutes les usines ;
- par objet, le **manque** et le **surplus** ;
- le détail : quelle usine, et pourquoi (entrée non reliée, sortie reliée qui envoie moins, usine qui consomme plus qu'elle ne produit ou reçoit, sortie non reliée, produit sans être utilisé…).

Comme le bilan de l'usine, ce sont les valeurs aux horloges réglées : une usine en manque n'envoie pas moins pour autant dans ce calcul.

En bas, **Matériaux de construction (toutes les usines)** additionne les matériaux de chaque usine de la carte, y compris celles de l'autre joueur (voir « Matériaux de construction » plus bas), avec un bouton pour copier la liste.

## Plan au sol

L'onglet **Plan au sol** montre l'usine ouverte vue de dessus, sur une grille de fondations de 8 m × 8 m. Il sert à savoir **combien de fondations poser** et à ajuster la disposition.

- **Une case par bâtiment** : chaque machine, extracteur, générateur, conteneur et réservoir occupe une fondation. Les répartiteurs, groupeurs et jonctions occupent une demi-case (4 m). Les entrées et sorties d'usine sont des losanges (orange : convoyeur, bleu : tuyau) qui ne comptent pas de fondation.
- **La base vient du schéma** : les éléments sont rangés en colonnes et en rangées comme dans le schéma, sans les vides. Les liens du schéma sont tracés entre les cases (orange : convoyeur, bleu : tuyau). Quand le schéma change, le plan suit.
- **Ajuster** : glissez un élément. Un bâtiment s'aimante sur une fondation, un petit élément sur une demi-case. Un élément déplacé à la main garde sa place (bord plus épais) ; si sa nouvelle place était prise, l'élément qui suivait le schéma se décale sur la place libre la plus proche. **Remettre comme le schéma** (dans la sélection) ou **Tout remettre comme le schéma** (en bas du panneau) annule les déplacements.
- **Fondations** (haut du panneau) : pour l'étage affiché, le nombre de fondations **sous les bâtiments** et le **rectangle** de fondations qui contient tout (dessiné en pointillés jaunes sur le plan), avec ses dimensions en mètres. Avec plusieurs étages, le total de l'usine s'affiche aussi.
- **Étages** : la base est posée au premier étage. Pour faire monter un élément, choisissez son étage dans la sélection. La liste des étages va du plus haut au plus bas ; le bouton rond choisit l'étage affiché, les autres apparaissent en transparence (un lien vers un autre étage est en pointillés). Le nom et la hauteur (4 m par défaut) se modifient directement. ✕ supprime un étage : ses éléments reviennent à leur place tirée du schéma.
- **Chevauchements** : deux éléments du même étage posés l'un sur l'autre sont **en rouge** et listés dans le panneau ; un clic sur la ligne montre le premier.
- **Se déplacer** : molette pour zoomer, glisser le fond (bouton gauche ou molette) pour déplacer la vue, **Recentrer** pour voir toute l'usine. Échap désélectionne.

Le plan (étages et déplacements à la main) est enregistré avec l'usine et part dans le fichier exporté.

## Matériaux de construction

Le panneau de droite du plan au sol donne **tout ce qu'il faut pour construire l'usine** :
- **Total** : chaque objet et sa quantité, du plus grand au plus petit. **Copier la liste** la met dans le presse-papiers en texte (à coller dans un message ou un bloc-notes).
- **Par catégorie** (cliquer pour déplier) : bâtiments, convoyeurs, tuyaux, logistique, électricité, fondations, avec ce qui est compté (« Constructeur × 3 », « Convoyeur Mk.2 46 m ») et leurs matériaux.
- **Fondations par étage** : les fondations sous les bâtiments de chaque étage, plus celles que vous ajoutez à la main (allées, marge), au modèle choisi pour l'étage (1, 2 ou 4 m, asphalte, béton, métal, verre…).
- **Ajoutés à la main** : pylônes et supports de convoyeur ou de pipeline, poteaux et pylônes électriques, pompes, valves, passages de sol… Choisissez l'élément dans la liste, puis réglez la quantité. La ligne électrique se compte en mètres (1 câble par 25 m).

Ce qui est compté :
- un bâtiment par élément du schéma (la jonction de tuyaux compte comme une jonction de pipeline ; les entrées et sorties d'usine ne coûtent rien) ;
- chaque **lien** à sa longueur au sol : calculée sur le plan, d'un centre à l'autre en équerre (en avançant le long de la grille). Pour la changer, sélectionnez le lien dans le **schéma** : un champ en mètres apparaît dans son étiquette. Tapez la vraie longueur, ou videz le champ pour revenir à la longueur calculée (✎ = longueur saisie). Un convoyeur coûte par tronçon de 56 m au plus ;
- si les deux bouts d'un lien sont à des **étages différents**, un convoyeur vertical (ou un tuyau) de la hauteur entre les étages, au même Mk que le lien (affiché « + 4 m ↕ » dans l'étiquette).

Le coût des convoyeurs, convoyeurs verticaux et tuyaux à la longueur (1 coût par 2 m) est tiré du fichier du jeu mais reste **à vérifier en jeu** : il est marqué d'un astérisque.

## Usines et fichiers

- Tout est **enregistré automatiquement** et rechargé à l'ouverture : dans le dossier Documents\Plans Satisfactory pour l'application, dans le navigateur sinon.
- **Barre du haut** : la liste permet de passer d'une usine à l'autre. Le nom se modifie directement. **Nouvelle** crée une usine vide. **Supprimer** demande confirmation et est définitif.
- **Exporter** enregistre l'usine en fichier `.json` (le nom proposé est celui de l'usine) : l'application ouvre la fenêtre « Enregistrer sous » de Windows, le navigateur la télécharge. C'est ce fichier qu'on envoie à l'autre joueur.
- **Importer** (barre du haut) ouvre un fichier `.json` comme nouvelle usine **à vous**, modifiable. Si le fichier est abîmé ou ne vient pas de l'outil, un message explique pourquoi. Pour ajouter l'usine de l'autre joueur en lecture seule, passez par la carte des usines.
- Les fichiers sont au format 5 depuis les matériaux de construction : l'outil relit les anciens fichiers (formats 1 et 2 avec un plan vide, format 3 sans la rotation, format 4 sans longueurs saisies ni ajouts), mais une ancienne version de l'outil ne lit pas les nouveaux. Les deux joueurs doivent avoir la même version.
- Dans le navigateur, le stockage peut être effacé (nettoyage du navigateur, autre PC) : exportez régulièrement vos usines importantes. Dans l'application, copiez de temps en temps le dossier Documents\Plans Satisfactory.
