/* Atelier Plages horaires - noyau métier (sans interface, testable avec Node) */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.PHCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Ordre d'affichage identique à SMI Server : dimanche en premier.
  const WEEK = [
    ["sun", "Dimanche"], ["mon", "Lundi"], ["tue", "Mardi"], ["wed", "Mercredi"],
    ["thu", "Jeudi"], ["fri", "Vendredi"], ["sat", "Samedi"]
  ];
  const SPECIAL = [["sp1", "Jour spécial type 1"], ["sp2", "Jour spécial type 2"], ["sp3", "Jour spécial type 3"]];
  const ROWS = [...WEEK, ...SPECIAL];
  const DAY_LABEL = Object.fromEntries(ROWS);

  function build(days, intervals) {
    return Object.fromEntries(ROWS.map(([id]) => [id, days.includes(id) ? intervals.map(i => [...i]) : []]));
  }

  const ALL_WEEK = WEEK.map(([id]) => id);
  const PROFILES = {
    security: {
      id: "security", name: "Agents de sécurité", short: "Sécurité",
      request: "Lundi au dimanche, 24 h/24",
      expected: build(ALL_WEEK, [[0, 1440]])
    },
    warehouse: {
      id: "warehouse", name: "Magasiniers", short: "Magasiniers",
      request: "Lundi au vendredi, 08h00–18h00",
      expected: build(["mon", "tue", "wed", "thu", "fri"], [[480, 1080]])
    },
    library: {
      id: "library", name: "Bibliothécaires", short: "Bibliothécaires",
      request: "Lundi, mardi, mercredi, vendredi : 09h00–10h30, 11h45–13h00, 16h15–17h00",
      expected: build(["mon", "tue", "wed", "fri"], [[540, 630], [705, 780], [975, 1020]])
    }
  };
  const PROFILE_ORDER = ["security", "warehouse", "library"];

  function blankSchedule() { return build([], []); }
  function fullSchedule() { return build(ROWS.map(r => r[0]), [[0, 1440]]); }
  function clone(intervals) { return JSON.parse(JSON.stringify(intervals)); }

  /* ---------- Heures ---------- */
  function parseTime(text, allow24) {
    if (typeof text !== "string") return null;
    const m = text.trim().match(/^(\d{1,2})\s*[:hH]\s*(\d{0,2})$/);
    if (!m) return null;
    const h = Number(m[1]);
    const mn = m[2] === "" ? 0 : Number(m[2]);
    if (mn > 59) return null;
    if (h === 24 && mn === 0) return allow24 ? 1440 : null;
    if (h > 23) return null;
    return h * 60 + mn;
  }
  // Affichage « mission » : 08h00
  function label(min) {
    if (min === 1440) return "24h00";
    return String(Math.floor(min / 60)).padStart(2, "0") + "h" + String(min % 60).padStart(2, "0");
  }
  // Affichage « SMI » : 8:00
  function clock(min) {
    return Math.floor(min / 60) + ":" + String(min % 60).padStart(2, "0");
  }
  function range(i) { return label(i[0]) + "–" + label(i[1]); }

  /* ---------- Saisie d'une tranche ---------- */
  function validateSlot(startText, endText, step) {
    const start = parseTime(startText, false);
    const end = parseTime(endText, true);
    if (start === null || end === null) {
      return { ok: false, message: "Heure non reconnue. Exemple attendu : 8:00 ou 08h00 (24:00 est possible uniquement en fin)." };
    }
    if (start >= end) {
      return { ok: false, message: "Le début doit précéder la fin. Les tranches qui traversent minuit ne sont pas utilisées dans cet atelier." };
    }
    for (const value of [start, end]) {
      if (value % step !== 0) {
        return { ok: false, message: "Avec un incrément de " + step + " mn, " + label(value) + " n’est pas possible. Modifiez l’incrément." };
      }
    }
    return { ok: true, interval: [start, end] };
  }

  /* ---------- Intervalles ---------- */
  function normalize(list) {
    const sorted = list.map(i => [...i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const out = [];
    for (const cur of sorted) {
      const last = out[out.length - 1];
      if (last && cur[0] <= last[1]) last[1] = Math.max(last[1], cur[1]);
      else out.push(cur);
    }
    return out;
  }
  function subtract(source, cover) {
    const res = [];
    const c = normalize(cover);
    for (const [s, e] of normalize(source)) {
      let cursor = s;
      for (const [cs, ce] of c) {
        if (ce <= cursor || cs >= e) continue;
        if (cs > cursor) res.push([cursor, cs]);
        cursor = Math.max(cursor, ce);
        if (cursor >= e) break;
      }
      if (cursor < e) res.push([cursor, e]);
    }
    return res;
  }
  function addInterval(list, interval) { return normalize([...list, interval]); }
  function removeInterval(list, interval) {
    return list.filter(i => !(i[0] === interval[0] && i[1] === interval[1])).map(i => [...i]);
  }

  /* ---------- Comparaison à la mission ---------- */
  function compareDay(actual, expected) {
    const a = normalize(actual), e = normalize(expected);
    return {
      valid: JSON.stringify(a) === JSON.stringify(e),
      missing: subtract(e, a),
      extra: subtract(a, e),
      wholeDayExtra: e.length === 0 && a.length > 0,
      wholeDayMissing: a.length === 0 && e.length > 0
    };
  }
  // Seuls les sept jours de la semaine sont comparés (jours spéciaux hors périmètre).
  function compareProfile(intervals, profileId) {
    const expected = PROFILES[profileId].expected;
    const issues = [];
    for (const [id, name] of WEEK) {
      const r = compareDay(intervals[id] || [], expected[id]);
      if (r.valid) continue;
      let text;
      if (r.wholeDayExtra) text = name + " : journée ajoutée à tort";
      else if (r.wholeDayMissing) text = name + " : journée oubliée";
      else {
        const parts = [];
        if (r.missing.length) parts.push("période manquante " + r.missing.map(range).join(", "));
        if (r.extra.length) parts.push("période en trop " + r.extra.map(range).join(", "));
        text = name + " : " + parts.join(" ; ");
      }
      issues.push({ dayId: id, text });
    }
    return { valid: issues.length === 0, issues };
  }

  function classify(name) {
    const n = String(name).toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (n.includes("bibli")) return "library";
    if (n.includes("magasin")) return "warehouse";
    if (n.includes("secu")) return "security";
    return null;
  }

  function isAuthorized(intervals, dayId, minutes) {
    return normalize(intervals[dayId] || []).some(([s, e]) => minutes >= s && minutes < e);
  }

  /* ---------- Situations ---------- */
  const SCENARIOS = [
    { id: "s1", profile: "library", day: "thu", minutes: 570, text: "Une bibliothécaire badge le jeudi à 09h30." },
    { id: "s2", profile: "warehouse", day: "fri", minutes: 1095, text: "Un magasinier badge le vendredi à 18h15." },
    { id: "s3", profile: "security", day: "sun", minutes: 180, text: "Un agent de sécurité badge le dimanche à 03h00." }
  ];
  function expectedAnswer(s) { return isAuthorized(PROFILES[s.profile].expected, s.day, s.minutes); }

  return {
    WEEK, SPECIAL, ROWS, DAY_LABEL, PROFILES, PROFILE_ORDER, SCENARIOS,
    blankSchedule, fullSchedule, clone,
    parseTime, label, clock, range, validateSlot,
    normalize, subtract, addInterval, removeInterval,
    compareDay, compareProfile, classify, isAuthorized, expectedAnswer
  };
});
