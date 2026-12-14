const assert = require("assert");
const C = require("../js/core.js");
let ok = 0, ko = 0;
function t(name, fn) { try { fn(); ok++; console.log("  OK  " + name); } catch (e) { ko++; console.log("  KO  " + name + "\n      " + e.message); } }
console.log("Atelier Création d'usagers — tests métier");

const U = (nom, prenom, code, matricule, droits) => ({ nom, prenom, code, matricule, droits });

t("code logique : obligatoire", () => assert.strictEqual(C.checkCode("  ", []).ok, false));
t("code logique : lettres et chiffres acceptés", () => { assert.ok(C.checkCode("BADGE001", []).ok); assert.ok(C.checkCode("a1B2", []).ok); });
t("code logique : espace, tiret, accent refusés", () => {
  for (const bad of ["BA DGE", "BADGE-1", "badgé1", "12_3", "a.b"]) assert.strictEqual(C.checkCode(bad, []).ok, false, bad);
});
t("code logique : unicité (insensible à la casse)", () => {
  assert.strictEqual(C.checkCode("ABC1", ["abc1"]).ok, false);
  assert.ok(C.checkCode("ABC2", ["abc1"]).ok);
});
t("enregistrement : nom, prénom et code obligatoires", () => {
  assert.strictEqual(C.blockingIssues(U("", "", "", "", []), []).length, 3);
  assert.strictEqual(C.blockingIssues(U("Dupont", "Marie", "M1", "", []), []).length, 0);
});
t("matricule identique entre usagers accepté", () => {
  const r = C.evaluate([U("A", "a", "C1", "M1", ["mag"]), U("B", "b", "C2", "M1", ["bib"]), U("C", "c", "C3", "M1", ["sec"])]);
  assert.ok(r.success);
});
t("mission réussie : 3 usagers, codes uniques, trois droits", () => {
  const r = C.evaluate([U("A", "a", "C1", "M1", ["mag"]), U("B", "b", "C2", "M2", ["bib"]), U("C", "c", "C3", "M3", ["sec"])]);
  assert.ok(r.success && r.countOk && r.missingDroits.length === 0);
});
t("moins de 3 usagers : mission non réussie", () => {
  const r = C.evaluate([U("A", "a", "C1", "M1", ["mag"]), U("B", "b", "C2", "M2", ["bib"])]);
  assert.strictEqual(r.countOk, false); assert.strictEqual(r.success, false);
});
t("usager sans droit : écart signalé", () => {
  const r = C.evaluate([U("A", "a", "C1", "M1", []), U("B", "b", "C2", "M2", ["bib"]), U("C", "c", "C3", "M3", ["sec"])]);
  assert.strictEqual(r.success, false);
  assert.ok(r.rows[0].issues.some(i => i.includes("droit")));
});
t("un droit non utilisé : signalé dans le bilan", () => {
  const r = C.evaluate([U("A", "a", "C1", "M1", ["mag"]), U("B", "b", "C2", "M2", ["mag"]), U("C", "c", "C3", "M3", ["sec"])]);
  assert.deepStrictEqual(r.missingDroits, ["Bibliothécaires"]); assert.strictEqual(r.success, false);
});
t("code en double détecté dans le bilan", () => {
  const r = C.evaluate([U("A", "a", "C1", "M1", ["mag"]), U("B", "b", "c1", "M2", ["bib"]), U("C", "c", "C3", "M3", ["sec"])]);
  assert.strictEqual(r.success, false);
});
t("matricule manquant : écart non bloquant", () => {
  assert.strictEqual(C.blockingIssues(U("A", "a", "C1", "", ["mag"]), []).length, 0);
  assert.ok(C.softIssues(U("A", "a", "C1", "", ["mag"])).length === 1);
});
t("droit parasite « qdqsdq » : écart signalé et non compté", () => {
  const r = C.evaluate([U("A", "a", "C1", "M1", ["qdq"]), U("B", "b", "C2", "M2", ["bib"]), U("C", "c", "C3", "M3", ["sec"])]);
  assert.strictEqual(r.success, false);
  assert.ok(r.rows[0].issues.some(i => i.includes("qdqsdq")));
  assert.deepStrictEqual(r.missingDroits, ["Magasiniers"]);
});
t("liste de choix : 4 droits dans l'ordre de SMI", () => {
  assert.deepStrictEqual(C.DROITS_LIST.map(d => d.name), ["Bibliothécaires", "Magasiniers", "qdqsdq", "Sécurité 24/24"]);
});
t("type usager : 3 valeurs, Permanent par défaut, correspondance contrat", () => {
  assert.deepStrictEqual(C.TYPES.map(x => x.name), ["Permanent", "Temporaire", "Visiteur"]);
  assert.strictEqual(C.DEFAULT_TYPE, "perm");
  assert.deepStrictEqual(C.TYPES.map(x => x.contract), ["CDI", "CDD / alternant", "visiteur"]);
});
t("état crise : 2 valeurs, « Changement de droits » par défaut", () => {
  assert.deepStrictEqual(C.CRISES.map(x => x.name), ["Changement de droits", "Pas de changement"]);
  assert.strictEqual(C.DEFAULT_CRISE, "chg");
});
t("dates de validité : format JJ-MM-AAAA, dates réelles seulement", () => {
  assert.ok(C.parseDMY("12-10-2026") !== null); assert.ok(C.parseDMY("1-2-2027") !== null);
  for (const bad of ["31-02-2026", "12/10/2026", "2026-10-12", "aa-bb-cccc", "", "32-01-2026"]) assert.strictEqual(C.parseDMY(bad), null, bad);
});
t("dates de validité : début obligatoire, fin facultative, fin >= début", () => {
  assert.strictEqual(C.dateIssues({ debut: "12-10-2026", fin: "" }).length, 0);
  assert.strictEqual(C.dateIssues({ debut: "12-10-2026", fin: "12-10-2026" }).length, 0);
  assert.strictEqual(C.dateIssues({ debut: "12-10-2026", fin: "11-10-2026" }).length, 1);
  assert.strictEqual(C.dateIssues({ debut: "", fin: "" }).length, 1);
  assert.strictEqual(C.dateIssues({ debut: "12-10-2026", fin: "xx" }).length, 1);
});
t("clavier CIP : 0100 par défaut, chiffres uniquement, facultatif", () => {
  assert.strictEqual(C.DEFAULT_CIP, "0100");
  assert.strictEqual(C.cipIssues({ cip: "0100" }).length, 0);
  assert.strictEqual(C.cipIssues({ cip: "" }).length, 0);
  assert.strictEqual(C.cipIssues({ cip: "12a4" }).length, 1);
  assert.strictEqual(C.cipIssues({ cip: "12 34" }).length, 1);
});
t("domaine ME/HS : « Aucun » par défaut", () => {
  assert.strictEqual(C.DEFAULT_MEHS, "none"); assert.strictEqual(C.MEHS_BY_ID[C.DEFAULT_MEHS].name, "Aucun");
});
t("confirmation de passage : types 1 à 4, type 1 par défaut", () => {
  assert.deepStrictEqual(C.CONF_TYPES, ["1", "2", "3", "4"]); assert.strictEqual(C.DEFAULT_CONF, "1");
});
t("formats de date", () => {
  const ts = new Date(2026, 9, 12, 12, 52, 19).getTime();
  assert.strictEqual(C.fmtDateTime(ts), "12/10/2026 12:52:19"); assert.strictEqual(C.fmtDateDash(ts), "12-10-2026");
});
console.log("\n" + ok + " réussis, " + ko + " échoués");
process.exit(ko ? 1 : 0);
