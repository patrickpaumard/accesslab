# Atelier interactif — Plages horaires (version 2)

Reconstruction complète de l'atelier d'apprentissage de la conception horaire pour SMI Server.
Application autonome HTML / CSS / JavaScript : aucun serveur, aucun compte, aucun accès réseau.

## Ouvrir

1. Ouvrir `index.html` dans Edge, Chrome ou Firefox.
2. Lire la feuille de mission, puis « Accéder à SMI Server ».
3. Renseigner un identifiant et un code de démonstration quelconques : les deux champs doivent simplement être non vides.
4. Menu burger → Horaires → Plages horaires.
5. Créer les trois plages, valider chacune avec la coche verte ✔, puis envoyer uniquement les
   « dernières modifications » depuis la flèche de téléchargement en haut à droite.
6. Le rapport s'ouvre ; on peut enchaîner sur les trois situations à prédire.

## Parcours et garde-fous pédagogiques

- La feuille de mission reste accessible (bouton « Mission & notes »), avec un bloc-notes enregistré localement.
- Les menus et boutons hors périmètre affichent « Accès refusé ».
- Indice de clic droit après 10 s sans action dans l'éditeur.
- La plage « XX -- 24/24 [Formation] » existante doit être renommée (« Sécurité… ») et réutilisée.
- Clic droit : colonne de gauche (Ajouter / Supprimer / Renommer), grille (Ajouter ou Supprimer / Copier / Coller).
- Clic droit > Ajouter sur une journée crée une tranche à l'endroit cliqué (durée = Fin − Début du formulaire, 1 h par défaut) ; on peut en créer plusieurs par journée, puis les ajuster avec les bords. Pour 11h45 ou 16h15, passer l'incrément à 15 mn.
- Un écart avec la mission déclenche une confirmation, localisée par jour et période, et reste consigné dans le rapport.
- « Téléchargement base complète » est bloqué (effet séisme + alerte). Seules les dernières modifications finalisent la mission.
- Une tranche s'étire ou se raccourcit à la souris en tirant sur son bord gauche ou droit (l'horaire s'affiche en direct). Le déplacement suit l'incrément choisi et ne dépasse pas la tranche voisine.
- ✖ annule les modifications non validées de la plage sélectionnée.

## Tests

```
node tests/run-tests.js
```

17 contrôles métier (heures, bornes, fusion des intervalles, jours oubliés / ajoutés, trois créneaux
bibliothécaires, situations). Le parcours dans l'interface est décrit dans `tests/TESTS_MANUELS.md`.

## Structure

- `index.html` — écrans (mission, connexion, SMI, dialogues)
- `css/atelier.css` — styles
- `img/` — icônes, logo et boutons découpés dans une capture réelle de SMI Server (tableau de bord, 2560 px)
- `js/core.js` — logique métier, sans interface
- `js/app.js` — interface et parcours
- `HYPOTHESES.md` — conventions provisoires et points à valider dans SMI Server
