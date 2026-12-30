---
name: design
description: "Concevoir un changement visible avant de le coder : brief et 2 ou 3 maquettes avec les vrais composants par le sous-agent designer, choix de l'utilisateur sur captures, puis critique du rendu face à la maquette et à l'écran de référence par le sous-agent design-critic."
when_to_use: "Dès l'échelle Standard, avant d'implémenter un changement visible : écran ou route nouvelle, fonctionnalité ajoutée à un écran existant (bouton, colonne, encart, champ, onglet), écran ou parcours repensé, story avec écran. Aussi sur demande : 'design', 'maquette', 'repense', 'intègre au mieux', 'comment l'intégrer', 'propose une UI'. NE PAS déclencher en Micro (libellé, espacement, couleur d'un composant existant : une ligne de lecture de design suffit, ui-patterns.md § Lecture de design), ni sur un changement sans rendu (service, Server Action seule, tool MCP sans widget)."
argument-hint: "[E01-S03 | description de la fonctionnalité ou de l'écran]"
---

# design : concevoir, faire choisir, coder, critiquer

L'agent qui code une fonctionnalité lui cherche une place et juge ses captures avec l'intention
qu'il avait en tête. Ici, trois rôles : le `designer` conçoit et maquette, l'implémenteur code
(skill `dev`), le `design-critic` juge à contexte neuf. L'utilisateur choisit **avant** le code, sur
des images, jamais sur une description.

## Étape 0 : la direction du projet

`docs/design/system.md § Direction` donne le goût de l'équipe. Si « Produits aimés » ou « Produits
refusés » est vide, poser les deux questions une seule fois, dans un même `AskUserQuestion`
(`multiSelect`) : quatre produits connus du même genre d'usage, chacun avec ce qui le distingue à
l'écran, « Autre » restant libre. Écrire les réponses dans la section : trois produits et ce qu'on
en garde, trois et ce qu'on en refuse. Une ancienne ligne « Références » déjà remplie devient
« Produits aimés » : elle ne se redemande pas. Dans le template lui-même (son manifeste de synchro
est présent), la section reste vide : le thème y est neutre.

## Étape 1 : brief, et maquettes s'il en faut

1. **Lancer l'agent `designer`** (`Agent`, `subagent_type: "designer"`) avec la demande telle que
   formulée, la story si elle existe, les routes touchées (route neuve : l'écran voisin), et ce que
   tu sais du contexte produit. Un connecteur de références d'écrans est disponible (Mobbin) : le
   dire.
2. **C'est lui qui mesure et rend le verdict** (`ui-patterns.md § Intégrer une fonctionnalité`), pas
   toi avant de l'avoir lancé :

| Verdict | Ce qu'il rend |
|---------|---------------|
| `ajouter` : une colonne, un champ, un filtre, une entrée de menu, aucun seuil franchi | Le brief complet sans maquette : sections 1 à 3, 6, 7 et 8 |
| `réorganiser la zone`, `repenser l'écran`, écran neuf, tiroir ou dialogue nouveau | Le brief et 2 ou 3 maquettes |

3. **Relire** : brief conforme à `.method/templates/design-brief.tmpl.md`, variantes qui diffèrent
   par la composition et non par la quantité, captures nettes avec des données remplies. Ouvre toi-même
   chaque capture 1280 : une variante que tu ne montrerais pas ne se montre pas. Un brief incomplet
   repart au designer une fois (`SendMessage`).
4. Pendant ce temps, établir le rayon d'impact du code (skill `dev`, § 2 bis) : ses seuils de
   consolidation se posent dans la même question.

## Étape 2 : une seule question à l'utilisateur

1. **Montrer** les captures de chaque variante, 1280 puis 375 (`SendUserFile` s'il existe, sinon les
   chemins), nommées A, B, C.
2. **Un seul `AskUserQuestion`**, quatre questions au plus, celles qui se posent vraiment :
   - *Quelle maquette ?* Une option par variante, la recommandée en premier : ce que l'utilisateur y
     gagne, ce qui disparaît, le coût.
   - *Et le code autour ?* Si un seuil de `coding-standards.md § Consolider avant d'ajouter` est
     franchi, avec les options qui y sont écrites.
   - *Les décisions du brief, section 8* : écart à la direction, terme renommé, confidentialité.

   Rien à demander (verdict `ajouter`, aucun seuil, section 8 vide) : pas de question.
3. **Après le choix**, renvoyer la réponse mot pour mot au `designer` (`SendMessage`) : il écrit la
   spécification et les critères (sections 6 et 7) de la variante retenue, amendements compris.

**Aucune réponse possible** (session sans utilisateur) : retenir la maquette recommandée, marquée « à
confirmer » dans le brief et en tête du rapport ; ajouter le code tel quel et noter la consolidation
dans `docs/consolidations.md`. Un refacto ne part jamais sans accord.

## Étape 3 : ranger le brief

Section « Design » de la story, ou plan en mode live, transmis tel quel à celui qui implémente et au
critique.

## Étape 4 : implémentation

Par le skill `dev` ou un agent `implementer`. La maquette retenue est le point de départ : son code
passe dans la vraie route, les données se branchent, tous les états se codent. Le dossier
`maquettes-temp/<sujet>/` disparaît à ce moment-là, sans toucher à ceux d'un autre sujet. Il n'entre
jamais dans un commit (`check:framework` le refuse). Tout écart au brief se justifie dans le rapport.

## Étape 5 : critique

1. **Lancer l'agent `design-critic`** (`Agent`, `subagent_type: "design-critic"`) avec le brief, les
   routes, les surfaces à ouvrir, les captures avant et celles de la maquette retenue, la liste des
   fichiers modifiés. Pas le raisonnement de l'implémenteur.
2. **NON JUGEABLE** (données trop maigres) : fournir une route ou des données qui remplissent
   l'écran, puis relancer ; ce passage ne compte pas comme un cycle. **CHANGES REQUESTED** : corriger HAUTE et MOYENNE (même lot, `SendMessage`), puis nouvelle
   critique. Un finding qui vise le brief repart au `designer`.
3. **Deux cycles au plus.** Au-delà, poser les findings restants à l'utilisateur. Les BASSE se
   listent, elles ne s'appliquent pas d'office.

## Trace

- Rapport de `revue`, ligne `Design :` : variante choisie ou « sans maquette (`ajouter`) », verdict du
  critique, cycles, emplacement du brief (`code-review.md § Preuve visuelle`).
- Mode story : les écarts au brief et leur raison en « Post-implémentation ».
- Une préférence exprimée par l'utilisateur en choisissant (« trop chargé », « j'aime B sauf… ») qui
  vaut au-delà de cet écran s'ajoute à `docs/design/system.md § Direction` et s'annonce.
