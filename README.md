# Ma boutique de cartes

Jeu de gestion pour iPhone. Aucune dépendance : HTML, CSS et modules JavaScript.

- `js/cards.js` : les 60 cartes et les produits
- `js/engine.js` : règles et économie (sans affichage)
- `js/art.js` : tous les dessins ; `js/avatar.js` : le personnage du joueur ; `js/shop.js` : la boutique animée ; `js/main.js` : les écrans
- `test/sim.mjs` : simulation d'équilibre (`node test/sim.mjs --check`) ; `test/planche.html` : tous les dessins

Étapes : 1. la base (faite) · 2. niveaux, personnage, accessoires, salle de jeu (faite) · 3. soirées tournoi (faite), employés, rachat de cartes

Avant chaque mise en ligne : `python3 version.py N` (N = numéro suivant), pour éviter tout mélange de versions sur le téléphone.
