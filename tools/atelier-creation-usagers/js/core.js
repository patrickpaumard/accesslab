/* Atelier Création d'usagers - noyau métier (sans interface, testable avec Node) */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.UsrCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Droits d'accès créés en amont dans SMI Server (noms relevés sur une capture de l'écran « Droits d'accès »).
  const DROITS = [
    { id: "mag", name: "Magasiniers" },
    { id: "bib", name: "Bibliothécaires" },
    { id: "sec", name: "Sécurité 24/24" }
  ];
  // Liste complète proposée par SMI dans la colonne « Droit d'accès » (ordre alphabétique relevé sur capture),
  // y compris « qdqsdq », un droit de test qui n'est pas attendu par la mission.
  const DROITS_LIST = [
    { id: "bib", name: "Bibliothécaires" },
    { id: "mag", name: "Magasiniers" },
    { id: "qdq", name: "qdqsdq" },
    { id: "sec", name: "Sécurité 24/24" }
  ];
  const DROIT_NAME = Object.fromEntries(DROITS_LIST.map(d => [d.id, d.name]));
  const EXPECTED_IDS = DROITS.map(d => d.id);
  // Liste « Type usager » de SMI (capture) et correspondance pédagogique avec le contrat de travail.
  const TYPES = [
    { id: "perm", name: "Permanent", contract: "CDI" },
    { id: "temp", name: "Temporaire", contract: "CDD / alternant" },
    { id: "visit", name: "Visiteur", contract: "visiteur" }
  ];
  const TYPE_BY_ID = Object.fromEntries(TYPES.map(t => [t.id, t]));
  const DEFAULT_TYPE = "perm";
  // Liste « Etat crise » de SMI (capture) et sa signification.
  const CRISES = [
    { id: "chg", name: "Changement de droits", desc: "l'usager subit les plages horaires du mode crise sélectionné" },
    { id: "none", name: "Pas de changement", desc: "l'usager reste sur le mode normal des plages horaires" }
  ];
  const CRISE_BY_ID = Object.fromEntries(CRISES.map(c => [c.id, c]));
  const DEFAULT_CRISE = "chg";
  // Domaine pour ME/HS : regroupement de zones où l'usager peut mettre en / hors service l'alarme.
  // Seule la valeur « Aucun » a été relevée sur capture ; les autres domaines du site sont inconnus.
  const MEHS = [{ id: "none", name: "Aucun" }];
  const MEHS_BY_ID = Object.fromEntries(MEHS.map(m => [m.id, m]));
  const DEFAULT_MEHS = "none";
  // Confirmation de passage : « Type usager » (1 à 4, supposé d'après les 4 cases) et « Type confirmés » (cases 1 à 4).
  const CONF_TYPES = ["1", "2", "3", "4"];
  const DEFAULT_CONF = "1";
  const REQUIRED_COUNT = 3;

  const clean = v => String(v == null ? "" : v).trim();
  const key = v => clean(v).toLowerCase();

  /* Code logique : obligatoire, alphanumérique, unique dans la base (insensible à la casse). */
  function checkCode(code, otherCodes) {
    const c = clean(code);
    if (!c) return { ok: false, message: "Le code logique est obligatoire." };
    if (!/^[A-Za-z0-9]+$/.test(c)) {
      return { ok: false, message: "Le code logique ne peut contenir que des lettres et des chiffres, sans espace ni caractère spécial." };
    }
    if ((otherCodes || []).some(o => key(o) === key(c))) {
      return { ok: false, message: "Ce code logique est déjà utilisé par un autre usager : il doit être unique." };
    }
    return { ok: true };
  }

  /* Contrôles bloquants à l'enregistrement d'un usager. */
  function blockingIssues(u, otherCodes) {
    const issues = [];
    if (!clean(u.nom)) issues.push("Le nom est obligatoire.");
    if (!clean(u.prenom)) issues.push("Le prénom est obligatoire.");
    const c = checkCode(u.code, otherCodes);
    if (!c.ok) issues.push(c.message);
    return issues;
  }

  /* Écarts non bloquants (relevés dans le rapport). */
  function softIssues(u) {
    const issues = [];
    if (!clean(u.matricule)) issues.push("Matricule non renseigné.");
    if (!(u.droits || []).length) issues.push("Aucun droit d'accès attribué.");
    const wrong = (u.droits || []).filter(id => !EXPECTED_IDS.includes(id));
    if (wrong.length) issues.push("Droit non attendu : " + wrong.map(id => "« " + (DROIT_NAME[id] || id) + " »").join(", ") + " (la mission demande Magasiniers, Bibliothécaires ou Sécurité 24/24).");
    return issues;
  }

  /* Bilan de la mission sur l'ensemble des usagers enregistrés. */
  function evaluate(usagers) {
    const rows = usagers.map((u, i) => {
      const others = usagers.filter((_, j) => j !== i).map(x => x.code);
      const issues = [...blockingIssues(u, others), ...softIssues(u)];
      return { usager: u, issues, ok: issues.length === 0 };
    });
    const used = new Set(usagers.flatMap(u => u.droits || []).filter(id => EXPECTED_IDS.includes(id)));
    const missingDroits = DROITS.filter(d => !used.has(d.id)).map(d => d.name);
    const countOk = usagers.length >= REQUIRED_COUNT;
    const allOk = rows.length > 0 && rows.every(r => r.ok);
    return {
      rows, countOk, missingDroits,
      success: countOk && allOk && missingDroits.length === 0
    };
  }

  /* Dates de validité au format JJ-MM-AAAA (celui affiché par SMI). */
  function parseDMY(str) {
    const m = clean(str).match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (!m) return null;
    const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt.getTime();
  }
  function dateIssues(u) {
    const issues = [];
    const deb = clean(u.debut), fin = clean(u.fin);
    const a = parseDMY(deb);
    if (!deb) issues.push("Le début de validité est obligatoire.");
    else if (a === null) issues.push("Début de validité : date invalide (format attendu JJ-MM-AAAA, par exemple 12-10-2026).");
    let b = null;
    if (fin) { b = parseDMY(fin); if (b === null) issues.push("Fin de validité : date invalide (format attendu JJ-MM-AAAA)."); }
    if (a !== null && b !== null && b < a) issues.push("La fin de validité ne peut pas être antérieure au début de validité.");
    return issues;
  }
  /* Code CIP : code tapé sur le clavier du lecteur. Supposé : chiffres uniquement, facultatif. */
  const DEFAULT_CIP = "0100";
  function cipIssues(u) {
    const c = clean(u.cip);
    return c && !/^[0-9]+$/.test(c) ? ["Clavier CIP : le code se tape sur le clavier du lecteur, il ne peut contenir que des chiffres."] : [];
  }
  function fmtDate(ts) {
    const d = new Date(ts), p = n => String(n).padStart(2, "0");
    return p(d.getDate()) + "/" + p(d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function fmtDateTime(ts) {
    const d = new Date(ts), p = n => String(n).padStart(2, "0");
    return fmtDate(ts) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }
  function fmtDateDash(ts) { return fmtDate(ts).replace(/\//g, "-"); }

  return { CONF_TYPES, DEFAULT_CONF, MEHS, MEHS_BY_ID, DEFAULT_MEHS, DEFAULT_CIP, cipIssues, parseDMY, dateIssues, CRISES, CRISE_BY_ID, DEFAULT_CRISE, TYPES, TYPE_BY_ID, DEFAULT_TYPE, DROITS, DROITS_LIST, DROIT_NAME, REQUIRED_COUNT, clean, checkCode, blockingIssues, softIssues, evaluate, fmtDate, fmtDateTime, fmtDateDash };
});
