# Parcours de test manuel

1. Mission visible avant la connexion. Un champ vide bloque l’accès ; deux champs renseignés ouvrent la simulation.
2. Tableau de bord : « Rechercher un usager » et les autres tuiles affichent « Accès refusé ». Burger > Horaires > Plages horaires : refusé.
3. « Créer un usager » : fiche « Détails usager » vide, alerte rouge à côté de Code Logique.
4. Valider à vide : message listant nom, prénom et code logique obligatoires.
5. Code « BAD CODE » (espace) : refusé. Code « BADGE001 » : accepté.
6. Valider sans droit : confirmation. « Revenir corriger » ouvre l'onglet Droits d'accès.
7. Onglet Droits d'accès : clic droit dans le tableau > Ajouter, liste déroulante de la ligne : choisir Magasiniers, valider : usager enregistré. Laisser une ligne vide : refus. Choisir deux fois le même droit : refus. Clic droit sur une ligne > Supprimer.
8. Nouvel usager (＋) avec le code « badge001 » : refusé (doublon, casse ignorée). Même matricule que le précédent : accepté.
9. Troisième usager sur le même droit : le rapport signale le droit non utilisé. Corriger le droit : « Mission réussie ».
10. Onglets Informations et Paramètres de connexion : refusés.
11. Après enregistrement : statut « Valide », bouton « Bloquer usager » visible, code logique grisé. Choisir « qdqsdq » : le rapport signale un droit non attendu.
12. Type usager : Permanent par défaut ; Temporaire et Visiteur proposés. Le choix apparaît dans le rapport et dans « Mission & notes ».
13. Etat crise : « Changement de droits » par défaut ; « Pas de changement » proposé. Le choix apparaît dans le rapport.
14. Dates de validité : début = date du jour. « 31-02-2026 » refusé ; une fin antérieure au début refusée ; une fin vide acceptée. Le rapport affiche la période.
15. Clavier CIP : « 0100 » par défaut ; « 12a4 » refusé ; une valeur numérique modifiée apparaît dans le rapport.
16. Domaine pour ME/HS : « Aucun » par défaut, seule valeur proposée ; il apparaît dans le rapport.
17. Confirmation de passage : type 1 par défaut (choix 1 à 4), quatre cases décochées. Cocher 1 et 2 : le rapport affiche « confirme les types : 1, 2 ».
18. Feuille de mission : les 10 consignes sont repliées au départ ; un clic déplie une consigne ; « Tout déplier / Tout replier » agit sur l'ensemble.
