# Registre de maintenabilité — lot 4

## Statut et périmètre
16 décembre 2026. Branche de travail **maintenance/lot4-r71**, fondée sur le candidat R71 `0c747f6bc2d8e38beb83fcc09ec0ff11911ce1c7`. La branche principale était R70 (`8dda1aa7fd3ccb79d2b599fe2a80d21fcdc1d19c`) au démarrage. La version publique demeure 0.18.1. La branche de maintenance hérite provisoirement de l'identifiant R71 : **elle ne doit pas être publiée telle quelle**. La promotion exige un candidat identifié distinctement, la qualification finale du lot 3 et l'autorisation de publication.

## Références graphiques
- R01 actif historique : archive `TMT_Referentiel_Graphique_R01_SANCTUARISE_PROD_0.16.2_2026-12-10.zip`, SHA-256 `9a1d45b9214cac8423f9d517bc08a230553a38144593f73a092fbab7f347afc5`. Les documents `00_LIRE_EN_PREMIER.md` et `AUDIT_STATIQUE.md` ont été consultés. Référence A25, 83 fichiers ; les cinq langues de cette version sont un état historique et non une limite actuelle.
- [Compléments R68 à R71](REFERENTIEL-GRAPHIQUE-R68.md) : les évolutions candidates restent distinctes des règles sanctuarisées. La recette R71 n'est pas assimilée à une approbation visuelle sur appareil.
- Pas de remplacement du R01, de modification de la palette ou de refonte de la géométrie au titre du lot 4.

## Inventaire CSS initial R71
| Fichier | Occurrences textuelles de !important |
|---|---:|
| pairing.css | 2485 |
| style.css | 387 |
| workspace-r35.css | 312 |
| public-tour.css | 174 |
| support.css | 111 |
| guide-a16.css | 26 |
| admin-stats.css | 5 |
| privacy.css | 1 |

Ces chiffres mesurent des occurrences, pas des erreurs ni des règles inutilement surchargées. La cascade historique comporte des dépendances de spécificité, d'ordre et de media queries. Aucun retrait global de !important.

## Première passe
- Six règles de premier niveau strictement dupliquées dans pairing.css et deux dans workspace-r35.css : conserver la dernière occurrence et supprimer la précédente, sans déplacer d'autres règles. Les blocs conditionnels ne sont pas modifiés.
- La hauteur mobile/tablette des conseils R71 est exprimée une seule fois par une propriété personnalisée locale, avec la même valeur clamp(80px,11dvh,108px) dans les quatre usages.
- README aligné avec la version publique 0.18.1 ; métadonnées de release inchangées.
- Contrôle automatisé du delta exact, recette Chromium/Firefox/WebKit, captures et contrôles WCAG hérités de R71.

## Travaux restant à qualifier
1. Examiner les autres surcharges par composant, inventorier sélecteurs et conditions, et comparer les styles calculés avant/après. Aucun regroupement de règles non identiques sans preuve.
2. Examiner les dimensions communes et les tokens par composant ; conserver la valeur, l'unité, le contexte et la priorité de cascade.
3. Inventorier les RPC historiques, vérifier leurs appels directs, dépendances SQL, politiques, triggers et anciens clients. Une absence dans le frontend actuel ou des compteurs nuls ne prouve pas l'inutilité. Aucune suppression de fonction ni migration SQL dans cette passe.
4. Mettre à jour le référentiel actif seulement après qualification et validation des évolutions ; préserver les archives et leurs empreintes.

## Procédure
Exécuter les contrôles d'isolation, de fermeture du cache, de mise à jour et de delta lot 4, puis les suites navigateur. Inspecter les rapports et captures sur les cinq formats d'équipe, les quatre résolutions et les trois moteurs. Toute régression ou modification non autorisée bloque la promotion. Conserver les données locales et les contrats backend.

## Deuxième passe — dimensions et preuve de cascade

Quatre nouvelles propriétés locales remplacent uniquement des répétitions de valeurs identiques : hauteur des conseils desktop, hauteur des contrôles desktop, empreinte du statut de connexion (28 px) et hauteur des onglets mobiles (32 px). Les valeurs, sélecteurs, unités et priorités de cascade sont conservés. Une comparaison automatisée recharge alternativement les deux feuilles CSS de la référence R71 et celles de maintenance dans le même document, sans changer le backend ni l'état du moteur, et vérifie les propriétés calculées des éléments ciblés. Les rapports sont conservés par navigateur ; la couverture ne constitue pas une preuve exhaustive de tous les états visuels. Aucune suppression indiscriminée des surcharges ni promotion PROD.

## Troisième passe — déclarations CSS répétées

138 déclarations identiques supplémentaires supprimées (113 pairing, 21 workspace, 4 public-tour), dont 40 portant !important. Seules les occurrences antérieures d'une même déclaration sous un sélecteur textuellement identique au niveau inconditionnel sont supprimées. Les dernières occurrences, les règles conditionnelles, les variantes de valeurs et les priorités utiles sont conservées. Le contrôle statique reconstruit exactement le delta autorisé à partir de la référence R71. Le comparateur couvre désormais public-tour.css et background-image. Les valeurs de background-color entièrement transparentes, même lorsque leurs composantes RGB diffèrent, sont journalisées comme équivalentes ; aucune différence de couleur non transparente n'est ignorée. La tolérance de mesure existante de 1 px est conservée. Le résultat Firefox de la deuxième passe avait signalé uniquement quatre différences de ce type sur les cartes ; cela ne vaut pas validation de la troisième passe.

## Quatrième passe — dimensions obsolètes et stabilisation du comparateur

53 déclarations numériques de dimensions supplémentaires supprimées : 11 pairing, 4 workspace, 4 public-tour, 34 style, dont 8 !important. Une déclaration n'est supprimée que si une valeur numérique valide pour la même propriété longue, le même sélecteur textuel et la même priorité figure plus loin au niveau inconditionnel de la même feuille. Les shorthands, expressions calc(), valeurs de repli, propriétés personnalisées et conditions restent inchangés. Le contrôle statique reconstruit ce delta. La comparaison inclut maintenant style.css. La recette précédente avait observé sous Firefox une couleur de transition partiellement transparente (alpha 0,01) lors du remplacement de feuilles ; les transitions CSS sont neutralisées uniquement durant la mesure statique puis rétablies. Ce diagnostic reste à confirmer par la nouvelle recette ; aucune différence visible n'est ignorée. La production, les animations de l'application et le moteur ne sont pas modifiés.

## Cinquième passe — priorités obsolètes et limite de refactorisation

Sur les quatre feuilles principales, cinq déclarations !important supplémentaires de propriétés de mise en page à valeur littérale sont identifiées puis retirées : visibilité du pictogramme de cycle (une règle ancienne), deux alignements du formulaire d'accès et deux déclarations répétées de l'en-tête. Les cinq remplacements sont autorisés par ancrage exact dans le contrôle de delta. Les dernières déclarations inconditionnelles du même sélecteur et de la même priorité restent intactes. Les tests de styles couvrent également les pictogrammes de cycle, le formulaire d'accès lorsqu'il est visible et la géométrie de l'en-tête.

Bilan de cette passe : 3 445 occurrences textuelles de !important contre 3 501 dans la référence R71. Le reste n'est pas assimilé à des surcharges inutiles. Une réduction plus importante imposerait de revoir les sélecteurs concurrents et les états de l'interface, ce qui doit faire l'objet d'une refactorisation distincte, qualifiée composant par composant. Aucun objectif arbitraire de réduction du nombre de !important. La quatrième passe a réussi Firefox ; les résultats complets de la cinquième passe restent à établir avant toute clôture.

## Stabilisation finale de la recette Chromium

Les quatre recettes Chromium lancées avec le comparateur à rechargement réseau n'avaient pas terminé au dernier contrôle ; les recettes Firefox et WebKit de la cinquième passe ont réussi. L'origine exacte du blocage n'est pas établie (journaux indisponibles pendant exécution). Le comparateur substitue désormais les feuilles de référence par des éléments style adjacents aux liens d'origine, dans le même ordre de cascade, puis restaure les liens. Les quatre feuilles concernées ne comportent pas d'import externe ; la substitution conserve les conditions media des liens. Les mesures sont bornées et les transitions sont neutralisées uniquement pendant la comparaison. Les fichiers d'application ne changent pas. La clôture exige encore le résultat Chromium sur ce dernier banc de test.

## Clôture technique du lot 4 — 16 décembre 2026

Périmètre de maintenance conservatrice : terminé et qualifié sur le code applicatif identique des commits `b17d9fecbebeafa5d648ebec64c9dea73f20e8ee` et `be639d5605e5090160b972d7cbfc5f6bde8633da`. La comparaison GitHub entre ces deux commits ne contient que le workflow, le comparateur de tests et ce registre ; aucune différence de code livré. Recette 49739145197 : Firefox (job 153223380756) et WebKit (job 153223380761) réussis. Recette 49740085105 : Chromium (job 153226426354) réussi, y compris les contrôles statiques. Chaque moteur a passé 27 comparaisons de 38 propriétés, les 20 configurations de formats/résolutions et les sept audits axe-core sans violation automatique. La substitution inline a produit sous WebKit un écart de géométrie à la restauration du CSS, alors que les valeurs candidat et référence des écarts rapportés étaient identiques. La comparaison par liens rechargés a réussi précédemment sur ce même code applicatif sous Firefox et WebKit ; elle est conservée pour ces deux moteurs. Chromium utilise la substitution inline qualifiée. Les assertions sont conservées. La recette consolidée de ce banc mixte constitue un contrôle supplémentaire, distinct des preuves déjà obtenues sur les fichiers applicatifs identiques.

Bilan : 8 règles dupliquées et 196 déclarations supprimées, 56 occurrences !important en moins, 5 dimensions centralisées, README et registre actualisés, 42 fonctions SQL inventoriées. Aucune suppression de RPC, les statistiques d'appels étant désactivées et certaines anciennes fonctions ayant des dépendances. Les 3 445 occurrences !important restantes ne sont pas déclarées superflues. Une refactorisation architecturale plus profonde constitue un chantier distinct. Limites : tests synthétiques sur navigateurs de bureau, contrôles WCAG non exhaustifs, appareils physiques et reconnexion native Firefox non certifiés ; la clôture du lot de maintenabilité ne vaut ni homologation PROD ni clôture de ces réserves du lot 3. La branche de maintenance conserve un identifiant de release temporaire ; aucune publication ni changement Supabase.
