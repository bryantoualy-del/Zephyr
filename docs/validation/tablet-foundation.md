# Chantier 02 — Zéphyr (tablette + priorité portrait)
Base : main 8bfe047636a584870ced374f194b8d7208008189, PR #36 fusionnée.
Le PDF approuvé « Zephyr_Premium_Mobile_Maquettes » source (390 × 844) confirme le suivi compact au scroll (identité/PV/CA/temp/tour), l'économie et la navigation basse fixes, la grille de caractéristiques repliée puis 3 × 2, les actions principales des Gantelets, les châtiments et les emplacements. L'implémentation actuelle conserve le flux et adapte le sélecteur compact approuvé (Normal, Avantage, Désavantage, saisie manuelle). Le visuel Gold attaque, déjà utilisé sur portrait, est aussi retenu en paysage. Ces changements n'introduisent aucun état métier, ne modifient ni coûts, ni sauvegarde, ni contrats RPG Connect.
 
## Portée
- En-tête paysage à trois colonnes ; statistiques au milieu, initiative et DD une seule fois ; état du tour dans la barre ; ressources +/- accessibles.
- Un seul accès permanent aux états via la carte PV ; menu d'états natif réutilisé. Portrait : accès secondaire existant conservé.
- Barre cible avec repos avant Suivant, couleurs sémantiques ; navigation secondaire uniquement pour les vues à plusieurs sous-sections.
- Le select historique et le bouton manuel restent autoritaires, pilotés par quatre commandes sans déclencher de jet ni dépense. Les autres écrans conservent le bouton manuel global.
- DA et fonds originaux, pictogramme de saisie manuelle prélevé dans Samoth@96aedde20e8c4a606e7619a5908caeceeca67636, `assets/icons/shared/v1.0.0/ui.edit.webp`, SHA256 `87e3061356068b1b4eb77a462b83d587aefd5796d4e4f82fcb60a4fe386b510e`.
 
## Recette
- `node --test tests/*.cjs` : 18 PASS.
- `e2e/tablet-foundation.mjs` Chromium et WebKit : 1180 × 820 / 760, états réels, sélecteurs natifs, cibles 44 px, non-consommation, navigation BINAH et rotation ; captures rendues dans navigateur.
- `e2e/mobile-cockpit.mjs` : Chromium et WebKit, 320/375/390/430 portrait, en-tête fixé, attaque visible, nav fixe, JDS dépliables, slots +/−, réaction, BINAH, rotation.
- `e2e/compact-cockpit.mjs` : JDS, aura native de Zéphyr, bénédiction, appui long, économie, annulation du repos.
- `e2e/storage-reliability.mjs` : Chromium PASS, reload, quota, export secours, retry, sauvegarde corrompue.
- `e2e/level11-smoke.mjs` : échec préexistant identique sur main et branche : l'overlay persistant de résultat d'arme spirituelle reste ouvert quand le test tente de naviguer vers Arsenal (ligne 290, appel 334). Ne pas contourner le flux validé ; le test devrait fermer le résultat avant navigation.
 
Limites : contrôles sous simulateurs Chromium/WebKit, pas d'iPhone/iPad physiques ni de session réelle Encounter. Au viewport 760, les sections basses du cockpit restent défilables comme sur main ; les commandes principales restent à portée. Le test tablette vérifie les modes et l'absence de mutation de ressources, pas l'intégralité des sorts. Aucun lancement chantier 03.
