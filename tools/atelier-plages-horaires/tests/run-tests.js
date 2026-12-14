const assert = require("assert");
const C = require("../js/core.js");
let ok = 0, ko = 0;
function t(name, fn) { try { fn(); ok++; console.log("  OK  " + name); } catch (e) { ko++; console.log("  KO  " + name + "\n      " + e.message); } }

console.log("Atelier Plages horaires — tests métier");

t("analyse des heures valides et invalides", () => {
  assert.strictEqual(C.parseTime("8:00", false), 480);
  assert.strictEqual(C.parseTime("08h30", false), 510);
  assert.strictEqual(C.parseTime("24:00", true), 1440);
  assert.strictEqual(C.parseTime("24:00", false), null);
  assert.strictEqual(C.parseTime("25:00", true), null);
  assert.strictEqual(C.parseTime("10:75", true), null);
  assert.strictEqual(C.parseTime("abc", true), null);
});
t("refus d'une tranche inversée / traversant minuit", () => {
  assert.strictEqual(C.validateSlot("18:00", "8:00", 30).ok, false);
  assert.strictEqual(C.validateSlot("8:00", "8:00", 30).ok, false);
});
t("incrément 30 mn : 11h45 refusé, 15 mn accepté", () => {
  assert.strictEqual(C.validateSlot("11:45", "13:00", 30).ok, false);
  assert.strictEqual(C.validateSlot("11:45", "13:00", 15).ok, true);
});
t("fusion des intervalles contigus ou chevauchants", () => {
  assert.deepStrictEqual(C.normalize([[600, 700], [480, 600], [650, 720]]), [[480, 720]]);
});
t("ordre de saisie sans incidence", () => {
  const a = C.compareDay([[975, 1020], [540, 630], [705, 780]], [[540, 630], [705, 780], [975, 1020]]);
  assert.strictEqual(a.valid, true);
});
t("sécurité : sept jours en 24 h/24", () => {
  const cfg = C.blankSchedule();
  C.WEEK.forEach(([id]) => { cfg[id] = [[0, 1440]]; });
  assert.strictEqual(C.compareProfile(cfg, "security").valid, true);
});
t("sécurité : un jour oublié est localisé", () => {
  const cfg = C.blankSchedule();
  C.WEEK.forEach(([id]) => { if (id !== "wed") cfg[id] = [[0, 1440]]; });
  const r = C.compareProfile(cfg, "security");
  assert.strictEqual(r.valid, false);
  assert.strictEqual(r.issues.length, 1);
  assert.ok(r.issues[0].text.startsWith("Mercredi : journée oubliée"));
});
t("magasiniers : lundi–vendredi 08h–18h conforme", () => {
  const cfg = C.blankSchedule();
  ["mon", "tue", "wed", "thu", "fri"].forEach(d => { cfg[d] = [[480, 1080]]; });
  assert.strictEqual(C.compareProfile(cfg, "warehouse").valid, true);
});
t("magasiniers : samedi ajouté à tort", () => {
  const cfg = C.blankSchedule();
  ["mon", "tue", "wed", "thu", "fri", "sat"].forEach(d => { cfg[d] = [[480, 1080]]; });
  const r = C.compareProfile(cfg, "warehouse");
  assert.strictEqual(r.valid, false);
  assert.ok(r.issues[0].text.includes("Samedi : journée ajoutée à tort"));
});
t("magasiniers : vendredi 07h30–18h30 → périodes en trop", () => {
  const cfg = C.blankSchedule();
  ["mon", "tue", "wed", "thu"].forEach(d => { cfg[d] = [[480, 1080]]; });
  cfg.fri = [[450, 1110]];
  const r = C.compareProfile(cfg, "warehouse");
  assert.strictEqual(r.issues.length, 1);
  assert.ok(r.issues[0].text.includes("07h30–08h00") && r.issues[0].text.includes("18h00–18h30"));
});
t("bibliothécaires : trois créneaux, quatre jours, jeudi vide", () => {
  const cfg = C.blankSchedule();
  ["mon", "tue", "wed", "fri"].forEach(d => { cfg[d] = [[540, 630], [705, 780], [975, 1020]]; });
  assert.strictEqual(C.compareProfile(cfg, "library").valid, true);
  cfg.thu = [[540, 630]];
  assert.strictEqual(C.compareProfile(cfg, "library").valid, false);
});
t("bibliothécaires : créneau 11h45–13h00 manquant un lundi", () => {
  const cfg = C.blankSchedule();
  ["mon", "tue", "wed", "fri"].forEach(d => { cfg[d] = [[540, 630], [705, 780], [975, 1020]]; });
  cfg.mon = [[540, 630], [975, 1020]];
  const r = C.compareProfile(cfg, "library");
  assert.ok(r.issues[0].text.includes("manquante 11h45–13h00"));
});
t("jours spéciaux ignorés par la comparaison", () => {
  const cfg = C.blankSchedule();
  ["mon", "tue", "wed", "thu", "fri"].forEach(d => { cfg[d] = [[480, 1080]]; });
  cfg.sp1 = [[0, 1440]];
  assert.strictEqual(C.compareProfile(cfg, "warehouse").valid, true);
});
t("convention début inclus / fin exclue", () => {
  const cfg = C.blankSchedule(); cfg.mon = [[480, 1080]];
  assert.strictEqual(C.isAuthorized(cfg, "mon", 480), true);
  assert.strictEqual(C.isAuthorized(cfg, "mon", 1079), true);
  assert.strictEqual(C.isAuthorized(cfg, "mon", 1080), false);
});
t("les trois situations ont les réponses attendues", () => {
  const exp = Object.fromEntries(C.SCENARIOS.map(s => [s.id, C.expectedAnswer(s)]));
  assert.deepStrictEqual(exp, { s1: false, s2: false, s3: true });
});
t("reconnaissance du profil par le nom", () => {
  assert.strictEqual(C.classify("Bibliothécaires [Formation]"), "library");
  assert.strictEqual(C.classify("MAGASINIERS"), "warehouse");
  assert.strictEqual(C.classify("Sécurité 24/24"), "security");
  assert.strictEqual(C.classify("XX -- 24/24 [Formation]"), null);
});
t("ajout / suppression d'un intervalle", () => {
  let l = C.addInterval([], [540, 630]);
  l = C.addInterval(l, [705, 780]);
  assert.strictEqual(l.length, 2);
  l = C.removeInterval(l, [540, 630]);
  assert.deepStrictEqual(l, [[705, 780]]);
});

console.log("\n" + ok + " réussis, " + ko + " échoués");
process.exit(ko ? 1 : 0);
