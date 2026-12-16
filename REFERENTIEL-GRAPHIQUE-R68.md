# Référentiel graphique — 0.18.1 R68

Statut : référence PREPROD approuvée par l'utilisateur et recette automatisée réussie ; candidat PROD préparé, non déployé. Ce document complète le R01 historique, sans l'écraser. Date : 15/12/2026.

## Sources immuables

- Référence PREPROD R68 : 390689ae1a9e61e85900861c202626a517f3385a (recette 49655536224 : succès).
- Base PROD réparée : cabd4d203100c726fe060834f7c730eb053b10b5.
- Version publique : 0.18.1 ; release technique : 0.18.1-prod-20261215-r68.

## Règles sanctuarisées

- R66–R68 : bureau, grille profil à deux lignes autour de l'axe médian des commandes ; pseudo 13 px ; rôle en dessous. Logo, boutons, dé centrés. Empreinte de connexion fixe 28 × 28 px, maillons et cadenas seul 16 px au centre (14,14), cadenas superposé 13 px centré à (21,21), diagonale 45°, aucun déplacement du pseudo ni des maillons lors des transitions. Tests géométriques du R68 conservés dans le dépôt PREPROD.
- R65–R67 : ordre capitaine : accès, présentation (nom, tournoi, capitaine, compteurs), composition. Joueur : aucun accès de gestion, présentation en premier, compteur d'estimations personnelles. Design B, logos authentiques à 86 %, étoile, statut et mention Mon profil. Trois colonnes bureau pour six joueurs ; disposition responsive existante.
- Conserver toutes les règles R01 hors évolutions explicitement approuvées. Aucun autre changement graphique, SQL, ni effacement du stockage local.

## Qualification et changement de version

R68 0.18.0 a réussi la recette intégrale 49657647386. La publication est renommée 0.18.1 à la demande de l'utilisateur ; seuls les identifiants de release, métadonnées et assertions associées changent. La recette ciblée vérifie la fermeture du cache, le démarrage et la migration avec les nouveaux identifiants.

## Promotion bloquante

1. Construire depuis PROD et intégrer uniquement le delta validé. Préserver domaine, clé publique, namespace PROD, garde d'hôte, configuration service worker, secours, CNAME et stockage. Interdire toute dépendance runtime TMTPreprod, URL de base de test et mention PREPROD dans le header.
2. Contrôler syntaxe JS, métadonnées, label, identifiants de release, closure du cache, absence de dépendances manquantes. Contrôles statiques du candidat réalisés : 64 URL de cache, toutes les ressources versionnées référencées par les cinq pages vérifiées.
3. Recette navigateur du paquet PROD final, migration depuis la PROD active, ouverture à froid, session admin, capitaine/joueur, démo, synchronisation et récupération, six langues, spotlights et responsive. Les tests PREPROD seuls ne suffisent pas.
4. Ne publier sur main qu'après qualification du candidat final et autorisation. Après déploiement, vérifier le site public et l'activation de la bonne release. Pas de suppression du stockage local.

Limite : aucune nouvelle capture navigateur finale du candidat PROD ; la recette PREPROD ne certifie pas le comportement en PROD. Le candidat ne doit pas être considéré comme déployé ou qualifié PROD.

## R69 — correction du plateau, règle graphique complémentaire

Pas de scrollbar interne dans les conseils du plateau desktop. À viewport et mode constants, la taille des cartes et les commandes ne changent pas lors de la validation des défenseurs ou des attaquants. À viewport et mode constants, la taille et l'interligne du texte des conseils sont invariants eux aussi. Seule la longueur des formulations peut être adaptée au contenu, sans réduction dynamique de la police, avec le texte intégral disponible en infobulle et pour les technologies d'assistance. Toute exception doit être vérifiée visuellement avant sanctuarisation définitive. Les étapes 8 et 12 présentent la matrice entière ; le ±5 doit rester dans sa cellule ; les spotlights ne doivent pas montrer de bordures internes superposées.

## R70 — règles complémentaires mobile (candidate)

Étape 4 : le spotlight cible toute la liste d’armée adverse visible, jamais une seule ligne. Pastilles d'estimations explosives : score et ±5 centrés ensemble, marqueur rouge lisible, taille de pastille inchangée. Le centre du symbole de connexion coïncide avec celui du pseudo dans le menu mobile ; les géométries R68 et R57 demeurent inchangées. Onglets équipe : retour à la ligne naturel depuis la gauche, police et hauteurs constantes ; pas d’étirement ni de centrage de la dernière ligne. Contrôle avant sanctuarisation.

## R71 — audit graphique, candidat

Harmonisation du ±5 dans la démo et les matrices, 22 étapes de visite (lecture complète, étoile, risque), texte des conseils à taille fixe sur mobile/tablette/desktop avec reformulation, alignement des onglets depuis la gauche et focus clavier visible. Recette des traductions réellement chargées ; les dimensions R68/R57 et le moteur ne changent pas. La qualification WebKit/Firefox et les captures physiques restent des conditions de sanctuarisation.

### R71 — accessibilité ciblée (candidate)

Corrections limitées aux couleurs de texte dont le contraste axe-core est inférieur à 4,5:1 : estimation neutre, légendes d'accueil, libellés de slots et de cycle, compteur du guide. Fonds, dimensions, géométrie, icônes et moteur préservés. L'étoile d'estimation déléguée reçoit un rôle d'image accessible sans modification visuelle. La recette échoue désormais si une violation WCAG automatisée est détectée dans les états audités ; les résultats incomplets restent à examiner manuellement.

### R71 — complément de revue manuelle UI-07 (candidate)

Les résultats axe-core non conclusifs ne sont pas assimilés à des succès : vérification des relations des menus et du guide, sémantique des groupes et de la progression, contraste des chiffres de présentation et de l'étoile de capitaine. Les couleurs de texte seules sont ajustées ; les fonds et géométries demeurent identiques. Les cartes avec gradients et les contrôles d'assistance nécessitent toujours une revue manuelle sur appareil. Les erreurs WebKit sont conservées comme bloquantes, sans filtrage des erreurs ; le banc attend la stabilisation réseau avant ses navigations. La reconnexion native Firefox n'est pas certifiée par l'événement synthétique de la recette.
