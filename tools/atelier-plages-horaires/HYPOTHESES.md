# Hypothèses techniques provisoires

Rien ci-dessous n'a été vérifié dans SMI Server. Ce sont des choix de l'atelier.

## Conventions

- Tranche = intervalle semi-ouvert : début inclus, fin exclue (08h00–18h00 autorise 08h00, pas 18h00).
- `24:00` accepté uniquement comme heure de fin. Les tranches traversant minuit sont refusées.
- Deux tranches contiguës ou qui se chevauchent sont fusionnées à la saisie.
- L'ordre de saisie des tranches n'a aucune incidence.
- Les trois « jours spéciaux type » sont ignorés par la comparaison à la mission.
- Le profil d'une plage est reconnu par son nom (« sécu », « magasin », « bibli »). Le nom d'origine
  « XX -- 24/24 » n'identifie aucun profil : la plage doit être renommée.
- Connexion simulée publique : aucun identifiant fixe n’est stocké ; deux champs non vides donnent accès à l’exercice.
- La progression est conservée dans le stockage local du navigateur (rien n'est envoyé).

- Étirement à la souris des tranches : fonction de l'atelier, non confirmée comme existante dans SMI Server. Le glissement est calé sur l'incrément et s'arrête à la tranche voisine ; deux tranches qui se touchent sont fusionnées au relâchement.

- Clic droit > Ajouter sur la grille : crée la tranche à l'endroit cliqué. C'est le choix de l'atelier ; SMI Server peut utiliser à la place les valeurs Début / Fin du formulaire.

- Apparence du tableau de bord et de la barre du haut : proportions et icônes relevées sur une capture 2560 px. La police (Verdana ou équivalent) est une estimation d'après les largeurs de texte. Le bouton de téléchargement orange avec pastille quand des modifications attendent est repris de la capture ; son retour au vert sans modification est supposé.

- Noms des plages : SMI ajoute « [Formation] » à chaque nom (vu sur trois captures, y compris « Nouvel élément[Formation] »). L'atelier l'ajoute automatiquement et on ne modifie que la partie avant le suffixe. Sur les captures, ni le choix de ce suffixe par SMI ni l'ordre de la liste ne sont certains : l'atelier garde l'ordre de création.
- Éditeur : couleurs, tailles et positions relevées sur une capture 2560 px (règle avec graduations à l'heure et à la demi-heure, bande d'onglets claire, formulaire du bas).

## Points les plus fragiles (à confirmer avec SMI Server)

- **Incrément** : la capture montre « 30 mn ». Les valeurs proposées ici (15 / 30 / 60 mn) sont une
  hypothèse, nécessaire pour saisir 11h45 et 16h15. Les valeurs réelles de SMI ne sont pas connues.
- Réaction réelle de SMI à des tranches qui se chevauchent (fusion ou refus).
- Libellés exacts du menu clic droit sur la grille (Ajouter / Supprimer / Copier / Coller reprennent la
  version précédente de l'atelier, pas une capture).
- Inclusivité réelle des bornes, exceptions calendaires, jours fériés, priorités, droits de création.
- Messages réels de validation et d'erreur, enchaînement exact des écrans après connexion.
- Rôle du périmètre « partout » pour la sécurité (hors exercice horaire).
