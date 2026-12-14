# Parcours de test manuel

1. Mission visible avant la connexion. Un champ vide bloque l’accès ; deux champs renseignés ouvrent la simulation.
2. Après connexion, cliquer « Créer un usager » ou un menu hors périmètre : « Accès refusé ».
3. Burger → Horaires → Plages horaires : 10 lignes (dimanche à samedi + 3 jours spéciaux).
4. Clic droit dans la colonne de gauche → Renommer la 24/24 en « Sécurité » → ✔ : validée.
5. Clic droit → Ajouter « Magasiniers » : lundi 8:00–18:00, copier/coller sur mardi à vendredi → ✔.
6. Ajouter « Bibliothécaires » : 11:45 refusé à 30 mn ; passer à 15 mn ; saisir 9:00–10:30, 11:45–13:00,
   16:15–17:00 le lundi ; copier/coller mardi, mercredi, vendredi → ✔.
7. Écarts à provoquer : coller un jeudi bibliothécaire (journée ajoutée), retirer une tranche,
   saisir 7:30–18:30 un vendredi magasinier, saisir 18:00–8:00 (refusé).
8. Téléchargement → « base complète » : séisme + alerte. « Dernières modifications » : rapport.
9. Situations attendues : bibliothécaire jeudi 09h30 refusé ; magasinier vendredi 18h15 refusé ;
   agent de sécurité dimanche 03h00 autorisé.
10. Étirement : tirer le bord droit d'une tranche 08h00–18h00 jusqu'à 19h00, puis le bord gauche jusqu'à 07h30 ;
    avec un incrément de 30 mn, 07h45 n'est pas atteignable (passer à 15 mn). Une tranche ne dépasse pas sa voisine.
11. Trois morceaux : incrément 15 mn ; clic droit > Ajouter vers 9h, 11h45 et 16h15 le lundi, puis ajuster les fins
    (10h30, 13h00, 17h00) avec les bords ; copier le lundi et le coller sur mardi, mercredi, vendredi.
