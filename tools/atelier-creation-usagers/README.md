# Atelier interactif — Création d'usagers

Atelier d'apprentissage pour SMI Server : créer trois usagers et les rattacher à leurs droits d'accès.
Application autonome HTML / CSS / JavaScript : aucun serveur, aucun compte, aucun accès réseau.

## Ouvrir

1. Ouvrir `index.html` dans Edge, Chrome ou Firefox.
2. Lire la feuille de mission (chaque consigne se déplie d'un clic, ou toutes d'un coup avec « Tout déplier »), puis « Accéder à SMI Server ».
3. Renseigner un identifiant et un code de démonstration quelconques : les deux champs doivent simplement être non vides.
4. Sur le tableau de bord, cliquer « Créer un usager ».
5. Renseigner Nom, Prénom, Code Logique, Matricule, puis ouvrir l'onglet « Droits d'accès » : clic droit dans le tableau > Ajouter, puis choisir le droit dans la liste déroulante de la ligne.
6. Valider avec la coche ✔. Recommencer avec le bouton ＋ (ou en repassant par le tableau de bord).
7. Au troisième usager enregistré, le rapport s'ouvre. Il reste consultable via « Mission & notes » > « Voir mon rapport ».

## Règles contrôlées

- 3 usagers, nom et prénom au choix.
- Code logique : obligatoire, alphanumérique (lettres et chiffres), **unique** dans la base (majuscules et minuscules confondues). Un code invalide ou en double bloque l'enregistrement.
- Type usager : liste Permanent / Temporaire / Visiteur (Permanent par défaut), avec la correspondance Permanent = CDI, Temporaire = CDD / alternant, Visiteur = visiteur. Le choix figure dans le rapport.
- Etat crise : liste Changement de droits (par défaut) / Pas de changement. Changement de droits = l'usager subit les plages horaires du mode crise sélectionné ; Pas de changement = il reste sur le mode normal des plages horaires. Le choix figure dans le rapport.
- Début / Fin de validité : dates (format JJ-MM-AAAA) pendant lesquelles l'usager est valide ; avant et après, il ne peut pas badger (souvent les dates du contrat). Le début vaut la date du jour par défaut et est obligatoire ; la fin peut rester vide ; une fin antérieure au début ou une date inexistante bloque l'enregistrement. Un sélecteur de calendrier est disponible via la flèche du champ.
- Clavier CIP : code que l'usager tape sur le clavier du lecteur ; `0100` par défaut, modifiable, chiffres uniquement, facultatif. Il figure dans le rapport.
- Domaine pour ME/HS : regroupement de zones où l'usager peut mettre en / hors service l'alarme ; seule la valeur « Aucun » est proposée (les autres domaines du site ne sont pas connus). Il figure dans le rapport.
- Confirmation de passage : le visiteur doit être accompagné d'un collaborateur ; le visiteur badge en premier, le confirmant badge ensuite dans les 60 secondes pour confirmer son passage. Champs : « Type usager » (1 à 4, 1 par défaut) et quatre cases « Type confirmés ». Le choix figure dans le rapport.
- Matricule : libre. Une valeur identique sur plusieurs usagers est acceptée. Un matricule vide est signalé dans le rapport.
- Droits d'accès : Magasiniers, Bibliothécaires, Sécurité 24/24. La liste propose aussi « qdqsdq », un droit de test : le choisir est signalé dans le rapport. Une ligne sans droit bloque l'enregistrement ; le même droit ne peut pas être ajouté deux fois ; enregistrer un usager sans aucune ligne demande confirmation et l'écart est consigné dans le rapport.
- Indice de clic droit après 10 s sans action dans l'onglet « Droits d'accès ».
- Après enregistrement : statut « Valide », code logique verrouillé.
- Réussite : 3 usagers conformes et les trois droits utilisés.
- Les menus et onglets hors périmètre affichent « Accès refusé ».

## Tests

```
node tests/run-tests.js
```

15 contrôles métier (code logique, unicité, matricule, droits, bilan). Le parcours dans l'interface est décrit dans `tests/TESTS_MANUELS.md`.

## Structure

- `index.html` — écrans (mission, connexion, SMI, fiche « Détails usager », dialogues)
- `css/atelier.css` — styles
- `js/core.js` — logique métier, sans interface
- `js/app.js` — interface et parcours
- `img/` — icônes, logo et boutons découpés dans des captures réelles de SMI Server
- `HYPOTHESES.md` — conventions provisoires et points à valider dans SMI Server
