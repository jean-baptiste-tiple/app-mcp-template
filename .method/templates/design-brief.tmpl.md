# Brief de design : [fonctionnalité ou écran]

<!-- Écrit par le sous-agent `designer` (skill `design`), en deux temps : sections 1 à 5 et 8 avec
     les maquettes, puis 6 et 7 une fois la variante choisie par l'utilisateur. Sans maquette
     (verdict `ajouter`) : 1 à 3, 6, 7 et 8, d'un coup.
     Mode story : section « Design » de la story. Mode live : dans le plan.
     Court : une ligne par point, une phrase de plus seulement si elle change une décision. -->

## 1. Problème

- **Qui et quand** : persona, contexte (bureau, terrain, mobile), fréquence.
- **Tâche** : ce que l'utilisateur cherche à accomplir, avec son verbe à lui.
- **Cas du signalement** : données, état et largeur exacts, ou « aucun ». Il se dessine en premier.
- **Objet de l'écran** : le seul que l'utilisateur pense (`ui-patterns.md § Principes UX`).
- **Mots décidés** : termes affichés qui ne se renomment pas.

## 2. Existant

- **Captures avant** et **mesures** (`.claude/design-shots/<sujet>/brief/`), ou l'écran voisin pour
  une route neuve.
- **Ce que l'écran fait déjà** : zones dans l'ordre de lecture, action principale, composants.
- **Où le concept apparaît déjà** dans l'app (recherche citée) : composant, libellé, position.

## 3. Verdict

- **Seuils franchis** (`ui-patterns.md § Intégrer une fonctionnalité`) : lesquels, ou « aucun ».
- `ajouter` / `réorganiser la zone` / `repenser l'écran`, et pourquoi.

## 4. Références

- **Écran de référence** du même type (`docs/design/system.md § Patterns de page`), à défaut l'écran
  de l'app le plus proche, nommé : ce qu'on en garde, ce qui ne convient pas ici.
- **Produits aimés** (`docs/design/system.md § Direction`) ou écrans trouvés (lien) : une idée
  précise prise à chacun, et ce qu'on évite des produits refusés.

## 5. Variantes

Deux ou trois, qui diffèrent par la **composition**. L'une est l'écran tel qu'on le dessinerait
aujourd'hui, la fonctionnalité prévue dès le départ.

| Variante | Parti pris en une phrase | Ce qui disparaît ou se déplace | Coût | Limite |
|----------|--------------------------|--------------------------------|------|--------|
| A | | | | |
| B | | | | |

- **Maquettes** : routes `/maquettes-temp/<sujet>/a`, `/b`, `/c`, et captures de chacune.
- **Recommandation** : celle qui sert le mieux la tâche, avec ce qu'on perd. La plus petite ne gagne
  qu'à gain égal.

## 6. Spécification de la variante retenue

- **Choix de l'utilisateur**, mot pour mot, amendements compris.
- **Ordre de lecture** : zones, action principale unique, où vivent les autres gestes.
- **Retiré ou déplacé** de l'existant.
- **Composants** réutilisés ; tout nouveau, avec ce qui casse sans lui.
- **États** : ce que montrent vide, chargement, erreur, envoi en cours, sans résultat, plafond,
  bloqué (`ui-patterns.md § États`), quand ils existent ici.
- **À 375** : ce que devient chaque zone.
- **Texte exact** : titres, boutons, messages. Une phrase sur un comportement cite la règle lue
  (chemin du service ou de la policy).

## 7. Critères d'acceptation

Vérifiables sur une capture ou une mesure ; le `design-critic` juge là-dessus.

- [ ] À 1280, l'œil tombe d'abord sur [élément] ; une seule action principale.
- [ ] À 375, [zone] [s'empile / passe en tiroir] ; [action principale] visible sans défiler.
- [ ] Mots hors tableaux : [n] au plus (référence : [n]). Aucun texte tronqué ni sur deux lignes parmi [dates, montants, états].
- [ ] [Élément retiré] n'apparaît plus à [ancien emplacement].
- [ ] L'état vide affiche [titre] et [action pour en sortir].

## 8. À trancher ou à fournir

- **Moteur** : donnée, champ, règle ou droit absent aujourd'hui, avec sa question de
  confidentialité (qui voit quoi, ce qui sort de l'organisation).
- **Décisions de l'utilisateur** en plus du choix de la maquette, avec conséquence et coût.
