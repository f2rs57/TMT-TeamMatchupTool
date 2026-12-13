TMT — Beta 0.16.2.4 : voir RELEASE-v0.16.2.4.txt pour les consignes de ce patch.

--- Notes historiques ---

# TMT — Beta 0.16.0 PROD — candidat P07

Base : RC19 PREPROD du 08/12/2026 + modules PROD 0.15.0 A16r2.
Périmètre : A14, A19, R09 et évolutions cumulatives RC19 ; A20/A22 exclues.

**Ne pas déployer avant P08/P09.** Migration SQL P06 obligatoire avant le frontend.

- Projet Supabase PROD, chemin GitHub Pages `/TMT-TeamMatchupTool/`, stockage PROD historique conservé.
- Migration historique v0.14.6, audit de retour arrière historique et diagnostic de secours conservés. Le diagnostic historique ne constitue pas une autorisation de rollback vers 0.15.0.
- PWA : cache PROD versionné, pas d’activation forcée par le nouveau SW ; fermer les onglets et fenêtres après synchronisation.
- Ne pas supprimer les workflows GitHub, les secrets ni les configurations de dépôt.
- Avant retour à 0.15.0 : synchroniser/exporter toutes les saisies 0.16.0, y compris les files hors ligne ; l’ancien validateur ne reconnaît pas le champ explosive. Ne pas supprimer la colonne ni les RPC v16. Un cache de retour arrière doit recevoir une version inédite.
- Liens d’accès strictement privés ; lien personnel réservé au capitaine ; renouveler les liens compromis et révoquer les accès indésirables. SEC01/SEC02 acceptés, non corrigés.
- Aucun déploiement, aucune modification SQL PROD réalisés lors de P07.
