# Hypothèses techniques provisoires

Rien ci-dessous n'a été vérifié dans SMI Server. Ce sont des choix de l'atelier.

## Ce qui n'est PAS fidèle à SMI

- **Onglet « Droits d'accès »** : structure relevée sur deux captures (deux tableaux, clic droit > Ajouter, colonne « Droit d'accès » en liste déroulante). Ce qui n'est PAS connu et a été supposé : la ligne créée par « Ajouter » démarre avec un droit **vide** (la capture montre « Bibliothécaires » déjà sélectionné : à confirmer, SMI peut proposer le premier de la liste par défaut) ; la colonne Propriété affiche « Formation » (liste inerte) ; les dates de validité, le bouton « ... », « Up » et « Down » sont affichés mais inertes ; le menu « Supprimer » sur une ligne est un ajout de l'atelier ; le tableau « Accès » du bas reste vide (on ignore comment SMI le remplit).
- **Droit parasite « qdqsdq »** : il apparaît dans la liste déroulante de SMI (capture). L'atelier le propose donc aussi ; le choisir est signalé dans le rapport comme « droit non attendu » et ne compte pas pour les trois droits.
- **Après l'enregistrement** (capture) : le statut passe de « Inconnu » à « Valide », un bouton « Bloquer usager » apparaît (inerte), le code logique devient non modifiable, et les dates de création et de modification affichent l'heure de l'enregistrement avec des secondes à 00. On ignore si ce comportement est identique à chaque modification ultérieure.
- **Noms des droits** : « Magasiniers[Formation] », « Bibliothécaires[Formation] », « Sécurité 24/24[Formation] », relevés sur une capture de l'écran « Droits d'accès ». Dans la liste déroulante du tableau, SMI affiche les noms sans le suffixe : Bibliothécaires, Magasiniers, qdqsdq, Sécurité 24/24.
- **Onglets « Informations » et « Paramètres de connexion »**, listes déroulantes, cases à cocher et tableau des badges : aucune capture de leur contenu. Ils sont affichés comme sur la capture de la fiche vide mais ne fonctionnent pas (« Accès refusé »).

## Conventions de l'atelier

- **Type usager** : les trois valeurs (Permanent, Temporaire, Visiteur) viennent d'une capture ; la correspondance avec le contrat (CDI, CDD / alternant, visiteur) vient de la consigne. L'atelier **ne vérifie pas** que le type choisi correspond à une situation, car la mission ne dit pas quel usager est en CDI, en CDD ou visiteur : le choix est seulement affiché dans le rapport. - **Confirmation de passage** : l'explication (visiteur accompagné, badge en premier, confirmant dans les 60 secondes) vient de la consigne. Supposé : « Type usager » propose les valeurs 1 à 4 (seule la valeur 1 est visible sur capture, déduit des quatre cases) ; les cases « Type confirmés » 1 à 4 désignent les types d'usagers dont cet usager peut confirmer le passage (lecture non confirmée). L'atelier ne vérifie rien : la mission ne dit pas quel usager est visiteur ni qui confirme ; le choix est seulement affiché dans le rapport. Le délai de 60 secondes n'est pas un champ de la fiche.
- **Domaine pour ME/HS** : la signification vient de la consigne. Seule la valeur « Aucun » a été relevée sur capture ; la liste n'en propose donc pas d'autre et on ignore les domaines réellement définis sur le site. « Liste rouge » et « Droit d'accès Prioritaire » restent inertes.
- **Clavier CIP** : la signification vient de la consigne et la valeur par défaut « 0100 » d'une capture. Supposé : chiffres uniquement, champ facultatif, aucune longueur imposée, aucune unicité exigée entre usagers (ce que SMI contrôle réellement est inconnu).
- **Début / Fin de validité** : la signification vient de la consigne. Le format JJ-MM-AAAA et le début pré-rempli à la date du jour viennent d'une capture. Supposé : la fin peut rester vide (pas de limite), une fin antérieure au début est refusée, et l'atelier ne compare pas ces dates à une valeur attendue (la mission ne fixe pas de date de contrat). Le sélecteur de calendrier est celui du navigateur, pas celui de SMI.
- **Etat crise** : les deux valeurs viennent d'une capture et leur signification de la consigne. Comme pour le type usager, l'atelier ne vérifie pas le choix (la mission ne dit pas quel usager doit changer de droits en crise) : il est seulement affiché dans le rapport. Les autres listes du groupe « Sécurité » (fin de validité, domaine pour ME/HS…) restent inertes.

- Code logique : lettres et chiffres uniquement, sans accent, espace ni caractère spécial ; unicité insensible à la casse (comportement supposé d'une base SQL standard). Aucune longueur maximale n'est imposée.
- Nom, prénom et code logique sont obligatoires pour enregistrer. Seule la capture de la fiche vide a été fournie : le caractère obligatoire des champs et le message d'erreur de SMI ne sont pas connus.
- « Les trois droits utilisés » : la consigne dit que chaque usager appartient à des droits d'accès (magasinier / bibliothécaire / sécurité 24/24). L'atelier en déduit un usager par droit. À corriger si le client attend autre chose.
- Un usager peut cumuler plusieurs droits (cases indépendantes).
- Statut « Inconnu », icône rouge « ! » et dates de création / modification : repris de la capture, sans évolution après l'enregistrement (comportement réel inconnu).
- Le compteur orange de la barre du haut reste à 000 : l'envoi des usagers vers les équipements (« Téléchargement utilisateur ») n'est pas simulé faute de capture.
- Connexion simulée publique : aucun identifiant fixe n’est stocké ; deux champs non vides donnent accès à l’exercice.
- La progression est conservée dans le stockage local du navigateur (rien n'est envoyé).
- Apparence : couleurs, tailles et positions relevées sur des captures 2560 px. La police (Verdana / Tahoma ou équivalent) est une estimation.
