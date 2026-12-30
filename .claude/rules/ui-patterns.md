---
paths:
  - "src/components/**/*.tsx"
  - "src/app/**/*.tsx"
  - "src/app/globals.css"
  - "widgets/**/*.tsx"
---

# Interface

Trois reproches reviennent sur les écrans livrés : trop de texte, des colonnes à la mauvaise largeur, pas
assez d'informations par écran. Ils se vérifient avant tout le reste, face à l'écran de référence du même
type (`docs/design/system.md § Patterns de page`).

## Lecture de design

Tout changement visible dès l'échelle Standard passe par le skill `design`, avant le code. En Micro, une
ligne dans le plan suffit : type d'écran, composants réutilisés, comportement sous `md`. La densité, le ton et
les interdits du projet sont dans `docs/design/system.md § Direction` ; la contredire se pose en question.

## Intégrer une fonctionnalité

Le défaut d'un agent est d'ajouter une boîte de plus à chaque story. Vérifier que l'écran dit toujours en une
phrase à quoi il sert, puis rendre un verdict :

- `ajouter` : une colonne, un filtre, un champ, une entrée de menu, dans une zone sous les seuils ;
- `réorganiser la zone` : la zone d'accueil franchit un seuil, elle se redessine ;
- `repenser l'écran` : l'écran franchit un seuil, ou sa tâche principale change.

**Seuils**, contrôlables sur capture :

- plus d'une action primaire visible dans l'écran ou dans une zone autonome ;
- plus de 5 actions au même niveau dans une barre ou une rangée ;
- plus de 7 champs sans regroupement ;
- l'action principale hors du premier écran à 1280 ;
- une zone nouvelle qui affiche une donnée déjà présente ailleurs sur l'écran ;
- une card ou une section dont le titre ne décrit plus tout son contenu ;
- une seconde liste ou une seconde entité que le brief ne justifie pas.

Hors `ajouter`, l'utilisateur choisit sur maquettes capturées (skill `design`). Intégrer, c'est aussi
retirer : dire ce qui est déplacé, fusionné ou enlevé. Un concept déjà présent dans l'app garde son
composant, son libellé, son icône et sa position.

## Principes UX

- **Une tâche principale par écran, une action primaire** (`Button` par défaut) ; le reste en
  `secondary`, `ghost` ou menu.
- **Un objet par écran**, celui que l'utilisateur pense (un client, une facture), jamais la structure du
  moteur : table de liaison, tâche de fond, état de synchronisation.
- **Ordre de lecture = ordre d'usage.** Le fréquent vient en premier et se fait en un geste ; le rare,
  l'avancé et le destructif se replient.
- **Seule l'exception se marque** : ni badge ni couleur pour l'état normal (« Actif » sur chaque ligne).
- **Proximité** : l'action à côté de l'objet qu'elle modifie ; des éléments liés se groupent par l'espace
  avant de se mettre dans une boîte.
- **Défauts pré-remplis** : à la création, rien n'est demandé qui a un bon défaut et se change après.
- **Le vocabulaire est celui de l'utilisateur** : ni état interne (`pending_sync`), ni nom de table, ni
  identifiant, ni compteur sans son objet (« 3 »). Un terme déjà affiché ailleurs ne se renomme pas sans
  poser la question, avec son coût : écrans, documents, outils MCP qui le portent.

## Design system verrouillé

`pnpm check:framework` refuse : couleur numérotée ou valeur brute, classe arbitraire de couleur, taille,
rayon ou couche (`bg-[…]`, `text-[…]`, `rounded-[…]`, `z-[…]`), `dark:` sur une couleur, `h-screen`,
`lucide-react` hors de `src/components/ui/`, tiret cadratin visible, règle CSS de base hors de
`@layer base`, surface flottante sans hauteur maximale, dossier `maquettes-temp/` oublié.

- Une couleur, une taille ou une ombre qui manque s'ajoute au thème (`src/app/globals.css`, bloc « THÈME
  PROJET », et `docs/design/system.md`), pas dans le composant.
- `widgets/**` : styles en ligne admis (la CSP des hosts les impose), avec les valeurs du thème.

## Composition

- Page : `PageContainer` (un seul `h1`), puis `PageSection`, `DataTable`, `StatCard`. On part du code de
  l'écran de référence et on remplace ses données.
- **Densité compacte** sauf direction contraire : lignes de tableau de 36 px au plus, premier contenu
  utile dans les 120 pixels sous le titre, pas une card par chiffre.
- **Chaque largeur vient de son contenu** : un champ ou une colonne courte (date, montant, état, code
  postal) a la largeur de sa donnée, un ou deux éléments par rangée prennent le reste. Tableaux :
  `tables-patterns.md § Largeurs de colonnes`.
- **Une card porte une hiérarchie**, pas un élément de liste : des éléments pairs se séparent par
  `divide-y` ou de l'espace.
- **Hiérarchie par le poids et la couleur avant la taille.** `text-muted-foreground` sert au texte
  secondaire, jamais à un titre.
- Un seul rythme vertical par page (`gap-6` ou `gap-8`). Navigation : une source, `NAV_ITEMS`.
- Paragraphes en `max-w-prose`. Titres sur deux lignes au plus à 375 : raccourcir le texte, puis la taille.

## Responsive

- Un écran se conçoit à 375 px puis s'élargit. Tout composant à colonnes ou à largeur fixe porte **dans son
  propre code** ce qu'il devient sous `md` : empilé, masqué, défilant.
- Un composant dont la composition dépend de la place (table, bande de chiffres, deux colonnes) suit la
  largeur de son conteneur (`@container`, `@xl:`). À 768 px le menu latéral apparaît et le contenu est
  plus étroit qu'à 700 : `md:` s'y trompe.
- Cibles de 44 px sous `md` (`h-11 md:h-9`), 8 px entre deux cibles.
- Une action révélée au survol l'est aussi au focus, et reste visible au doigt. Elle apparaît par
  `opacity`, sa place déjà prise : rien ne bouge au survol.
- Hauteurs en `dvh`. Rien de fixe sous `md` hors la barre de navigation ; en bas,
  `env(safe-area-inset-bottom)`.

## Surfaces flottantes

- Une surface se juge avec un contenu trop long, sur un écran bas.
- **Hauteur maximale et défilement sont dans le composant** : un écran n'a rien à ajouter, un `shadcn add`
  les retire (`component-registry.md § Réinstaller un composant`).
- **Titre et boutons ne défilent pas** : ce qui peut dépasser (formulaire, liste) va dans `DialogBody` ou
  `SheetBody`. Du texte sans champ ni bouton y porte `tabIndex={0}`, `role="group"` et un `aria-label`,
  sinon il ne défile pas au clavier.
- **Quelle surface** : `Dialog` pour une saisie ou une lecture brève ; `Sheet` à droite pour le détail ou
  l'historique d'un objet ; `AlertDialog` pour l'irréversible ; `Popover` pour un réglage sans bouton
  d'envoi ; `Tooltip` pour le nom d'une icône, jamais pour une information nécessaire.
- **Choisir une valeur** : 2 ou 3 choix, `ToggleGroup` ; 4 à 7, `Select` ; 8 et plus, ou plusieurs
  valeurs, `Combobox`.
- **Sous-menu** : 5 entrées courtes au plus ; au-delà, l'entrée ouvre un `Dialog` avec un `Combobox`.
- **`Badge` ou `Tag`** : un état posé par le système est un `Badge` ; un classement posé par
  l'utilisateur est un `Tag`, toujours neutre.
- **Ouverte depuis un menu** : le dialogue se place hors du menu, qui se démonte à la sélection, et
  `useReturnFocus` rend le focus.

## Fiches et gestes sur l'objet

- **Un geste principal** par fiche ; les autres groupés dans une rangée ou un menu `…` ; les destructifs à
  part, en bas.
- **Un geste rare ou destructif vit sur l'objet** (ligne, en-tête de fiche), discret, jamais au niveau de
  l'action primaire. Son infobulle nomme l'effet : « Retirer l'accès », pas « Gérer ».
- **Tiroir de détail** : `Sheet` en `sm:max-w-xl`. En-tête : visuel, nom, une ligne de contexte, état ;
  rien d'autre avant le premier contenu.
- **Une information = une ligne** quand elle tient. Propriétaire et partage : `Avatar` ou icône avec infobulle,
  pas une phrase grise.
- **Droits, fonctions ou options d'un objet** : une ligne par groupe (icône, libellé, nombre à droite), repliable
  (`Accordion`), fermée par défaut. Jamais une grille de cards étroites.
- **Choix exclusif** : option active en `secondary`, libellés qui disent ce qu'on choisit (« Toute
  l'équipe », pas « Mode A »). Une seule option possible : la valeur s'écrit en texte.

## États

Chargement, vide et erreur sont dus sur tout composant qui charge des données
(`feedback-patterns.md § Quand utiliser quoi`), plus trois souvent oubliés :

- **en cours** : bouton désactivé, `aria-busy`, pas de double envoi ;
- **filtré sans résultat**, différent de vide, avec « réinitialiser les filtres » ;
- **limite atteinte ou geste refusé** : la raison et ce qui débloque.

Tout geste a un retour visible là où l'utilisateur regarde, pas seulement un toast à l'autre bout de l'écran.

## Texte visible

- **Le moins possible.** Pas de phrase sous un titre, sauf si elle apprend ce que l'écran ne montre pas.
  Pas d'explication de l'évident, pas de texte qui répète le bouton. Exception : l'état vide de première
  utilisation, trois étapes au plus.
- Label au-dessus du champ, jamais un placeholder à sa place. Aide sous le champ, erreur dessous.
- **Une intention = un libellé** dans toute l'app : « Enregistrer » partout. Un verbe concret, jamais
  « Soumettre », « Valider » seul, ni « OK » sur de l'irréversible. Trois mots au plus sur un bouton.
- **Aucune promesse que le moteur ne tient pas** : un texte sur un partage, une suppression ou un délai
  s'écrit après lecture du service ou de la policy qui le porte.
- Aucune contradiction dans une vue : un compteur égale les éléments qu'il annonce.
- Accords calculés (« 1 outil », « 3 outils », « aucun outil »), jamais « outil(s) ».
- Données d'exemple réalistes : noms français plausibles, montants non ronds, dates variées. Ni « Jean
  Dupont », ni « Acme », ni verbe de brochure (« optimiser », « sans effort »).

## Icônes

- Phosphor (`/dist/ssr` dans un Server Component). Ni emoji, ni SVG dessiné à la main.
- Un bouton d'action porte une icône **et** un libellé. L'icône seule est réservée au menu, au thème, à la
  fermeture et aux gestes sur l'objet, avec `aria-label` et infobulle.
- États en grille dense : une forme par état, jamais la même icône en deux couleurs.
- Taille : `h-4 w-4` dans le texte (`Button` l'impose à la sienne), `h-6 w-6` dans un `EmptyState`.

## Mouvement

`transform` et `opacity` seulement, 150 à 300 ms ; au-delà, `motion-safe:` ou `useReducedMotion()`. Aucune
boucle décorative. Une animation montre un changement d'état ou une hiérarchie, sinon elle part.

## Signatures IA

Interdits, sauf si `docs/design/system.md § Direction` les nomme :

- dégradé sur du texte ou en fond violet et bleu, halo coloré, verre dépoli généralisé ;
- fond crème, mot en italique coloré dans un titre, étiquette en police à chasse fixe, bouton en pilule ;
- étiquette en petites capitales au-dessus de chaque titre ; sections numérotées « 01 / » ;
- point coloré sans état réel ; badge « BETA », compteur fictif, « v1.4.2 » en pied de page ;
- trois cards identiques en ligne ; grille « bento » avec une case vide ou décorative ;
- capture de produit reconstituée en `<div>` ; indicateur de défilement, texte vertical, curseur maison.

## Pages marketing

Une page publique (accueil, tarifs) suit une intention éditoriale : charger le skill `frontend-design` s'il
est disponible, garder les règles de ce fichier. Le premier écran tient à 375 et à 1280 : titre de deux
lignes, sous-titre de vingt mots, un bouton principal.

## Preuve visuelle

Une UI se juge en la regardant. `pnpm ui:shots <route> <route de référence>` : captures à 375, 768 et
1280 px, claires et sombres, dans `.ui-shots/`, et mesures de chaque écran. Derrière la connexion :
`pnpm ui:shots:recette`, mêmes options.

- **Surfaces** : `--ouvre "Relancer"` (répétable, `"Autres actions > Supprimer"` enchaîne) clique par nom
  accessible ; `--onglets "A,B"` capture chaque onglet comme une page. Un geste répété à chaque ligne s'ouvre
  sur la première ; tout autre nom absent ou ambigu fait échouer la commande, après les autres captures.
  Git Bash : `MSYS_NO_PATHCONV=1` devant, sinon `/` devient un chemin Windows.
- Une surface livrée sans capture ouverte n'est pas relue. Des données qui remplissent l'écran : assez de
  lignes, un nom long, un grand montant, le cas d'exception.
- Les mesures (mots hors tableaux, hauteur de ligne, lignes au premier écran, textes tronqués, débordements)
  se lisent face à la référence : un écart s'explique ou se corrige. Aucun écran de référence de ce type :
  l'écran de l'app le plus proche, nommé dans le brief ; à défaut, la maquette choisie.
- Repérer d'abord sur la capture un élément propre au diff : un serveur orphelin sert l'ancien build.
