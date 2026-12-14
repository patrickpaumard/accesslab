/* Atelier Plages horaires — application (interface + parcours) */
(function () {
  "use strict";
  const C = window.PHCore;
  const KEY = new URLSearchParams(location.search).has("e2e") ? "ph-atelier-e2e" : "ph-atelier-v2";
  const HINT_DELAY_MS = 10000;
  // SMI Server ajoute « [Formation] » à chaque nom de plage (vu sur les captures) : on stocke le nom sans suffixe.
  const SUF = "[Formation]";
  const base = n => (String(n).endsWith(SUF) ? String(n).slice(0, -SUF.length) : String(n));
  const shown = n => base(n) + SUF;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- État ---------------- */
  function fresh() {
    const full = C.fullSchedule();
    return {
      notes: "", selectedId: "existing", day: "sun", clipboard: null,
      pendingIds: [], deployed: false, rightClick: false, hintShown: false,
      journal: [], answers: {},
      schedules: [{
        id: "existing", name: "XX -- 24/24", existing: true,
        intervals: C.clone(full), snapshot: { name: "XX -- 24/24", intervals: C.clone(full) },
        saved: true, dirty: false, forced: false
      }]
    };
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.schedules) && s.schedules.length) {
        s.schedules.forEach(x => { x.name = base(x.name); if (x.snapshot) x.snapshot.name = base(x.snapshot.name); });
        return s;
      }
      return fresh();
    } catch (e) { return fresh(); }
  }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }
  function log(type, message) { S.journal.push({ at: Date.now(), type, message }); save(); }
  const cur = () => S.schedules.find(s => s.id === S.selectedId) || S.schedules[0];

  let selInterval = null;   // { day, index }
  let hintTimer = null;
  let pendingForce = null;  // plage en attente de confirmation

  /* ---------------- Utilitaires UI ---------------- */
  function show(id) { ["missionScreen", "loginScreen", "smiScreen"].forEach(x => { $("#" + x).hidden = x !== id; }); $("#notesBtn").hidden = id === "missionScreen"; if (id === "missionScreen") closeDrawer(); }
  function modal(dlg) { if (!dlg.open) dlg.showModal(); }
  let toastTimer;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200); }
  function deny(name) { $("#deniedName").textContent = name; modal($("#dlgDenied")); log("denied", "Accès refusé : " + name); }

  function tickClock() {
    const d = new Date();
    const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(d);
    const time = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    $$(".cdate").forEach(e => { e.textContent = date; });
    $$(".ctime").forEach(e => { e.textContent = time; });
  }
  setInterval(tickClock, 15000); tickClock();

  /* ---------------- Mission → connexion ---------------- */
  $("#startBtn").addEventListener("click", () => { show("loginScreen"); $("#loginId").focus(); });
  $("#loginForm").addEventListener("submit", e => {
    e.preventDefault();
    if ($("#loginId").value.trim() && $("#loginPwd").value) {
      $("#loginError").textContent = "";
      log("login", "Connexion réussie");
      show("smiScreen"); showDashboard(); renderPending();
    } else {
      $("#loginError").textContent = "Renseignez les deux champs pour accéder à la simulation.";
      log("login-fail", "Connexion incomplète");
    }
  });

  /* ---------------- Tiroir Mission & notes ---------------- */
  function openDrawer() { $("#drawer").hidden = false; $("#notes").value = S.notes; }
  function closeDrawer() { $("#drawer").hidden = true; }
  $("#notesBtn").addEventListener("click", openDrawer);
  $("#dwClose").addEventListener("click", closeDrawer);
  $("#notes").addEventListener("input", e => { S.notes = e.target.value; save(); });
  $("#restartBtn").addEventListener("click", () => {
    if (confirm("Recommencer la mission ? Votre progression et vos notes seront effacées.")) {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      location.reload();
    }
  });

  /* ---------------- Accès refusés génériques ---------------- */
  document.addEventListener("click", e => {
    const d = e.target.closest("[data-denied]");
    if (d) { e.preventDefault(); deny(d.dataset.denied); return; }
    const c = e.target.closest("[data-close]");
    if (c) c.closest("dialog").close();
    if (e.target.closest("[data-mission]")) { e.target.closest("dialog").close(); openDrawer(); }
    if (!e.target.closest(".ctx")) hideCtx();
    if (!e.target.closest(".dlwrap")) $("#dlMenu").hidden = true;
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { hideCtx(); $("#dlMenu").hidden = true; } });

  /* ---------------- Menu SMI ---------------- */
  function showDashboard() { $("#dashboard").hidden = false; $("#phView").hidden = true; closeMenus(); clearTimeout(hintTimer); }
  function closeMenus() { $("#mainMenu").hidden = true; $("#hoursSub").hidden = true; $("#hoursBtn").setAttribute("aria-expanded", "false"); }
  $("#burger").addEventListener("click", () => { const m = $("#mainMenu"); const open = m.hidden; closeMenus(); m.hidden = !open; });
  $("#homeBtn").addEventListener("click", showDashboard);
  $("#hoursBtn").addEventListener("click", () => { const s = $("#hoursSub"); s.hidden = !s.hidden; $("#hoursBtn").setAttribute("aria-expanded", String(!s.hidden)); });
  $("#openPh").addEventListener("click", openPh);
  $("#pendingBtn").addEventListener("click", () => toast(S.pendingIds.length ? S.pendingIds.length + " modification(s) validée(s), en attente d’envoi." : "Aucune modification en attente."));

  function openPh() {
    closeMenus();
    $("#dashboard").hidden = true; $("#phView").hidden = false;
    renderAll(); armHint();
    log("nav", "Ouverture de Horaires > Plages horaires");
  }
  function armHint() {
    clearTimeout(hintTimer);
    if (S.rightClick || S.hintShown) return;
    hintTimer = setTimeout(() => {
      if (!S.rightClick && !$("#phView").hidden) { S.hintShown = true; log("hint", "Indice clic droit affiché après 10 s d’inactivité"); modal($("#dlgHint")); }
    }, HINT_DELAY_MS);
  }
  $("#phView").addEventListener("pointerdown", () => armHint());
  function noteRightClick() { if (!S.rightClick) { S.rightClick = true; save(); } clearTimeout(hintTimer); }

  /* ---------------- Rendu éditeur ---------------- */
  function buildAxis() {
    const ax = $("#axis"); ax.innerHTML = "";
    for (let h = 0; h <= 24; h += 2) { const s = document.createElement("span"); s.style.left = (h / 24 * 100) + "%"; s.textContent = h; ax.appendChild(s); }
  }
  function renderList(editId) {
    const box = $("#phItems"); box.innerHTML = "";
    S.schedules.forEach(s => {
      const div = document.createElement("div");
      div.className = "pi" + (s.id === S.selectedId ? " sel" : "");
      div.dataset.id = s.id; div.tabIndex = 0; div.setAttribute("role", "option");
      if (editId === s.id) {
        const inp = document.createElement("input"); inp.value = s.name; inp.setAttribute("aria-label", "Nom de la plage horaire");
        const done = () => { const v = base(inp.value.trim()); if (v && v !== s.name) { s.name = v; s.dirty = true; log("rename", "Plage renommée : " + v); } save(); renderAll(); };
        inp.addEventListener("keydown", ev => { if (ev.key === "Enter") done(); if (ev.key === "Escape") renderAll(); });
        inp.addEventListener("blur", done);
        div.appendChild(inp); box.appendChild(div);
        setTimeout(() => { inp.focus(); inp.select(); }, 0);
      } else {
        div.innerHTML = esc(shown(s.name)) + (s.dirty ? ' <span class="dirty" title="Non validée">●</span>' : "");
        box.appendChild(div);
      }
    });
  }
  function renderGrid() {
    const s = cur(); const g = $("#grid"); g.innerHTML = "";
    C.ROWS.forEach(([id, name]) => {
      const row = document.createElement("div");
      row.className = "drow" + (id === S.day ? " cur" : ""); row.dataset.day = id;
      const lab = document.createElement("div"); lab.className = "dlabel"; lab.textContent = name;
      const rail = document.createElement("div"); rail.className = "rail";
      (s.intervals[id] || []).forEach((iv, i) => {
        const seg = document.createElement("div");
        seg.className = "seg" + (selInterval && selInterval.day === id && selInterval.index === i ? " sel" : "");
        seg.dataset.i = i; seg.style.left = (iv[0] / 1440 * 100) + "%"; seg.style.width = ((iv[1] - iv[0]) / 1440 * 100) + "%";
        seg.title = C.range(iv);
        ["l", "r"].forEach(side => { const h = document.createElement("i"); h.className = "h " + side; h.dataset.side = side; h.setAttribute("aria-hidden", "true"); seg.appendChild(h); });
        rail.appendChild(seg);
      });
      row.append(lab, rail); g.appendChild(row);
    });
  }
  function renderDaySelect() {
    const sel = $("#slDay");
    if (!sel.options.length) C.ROWS.forEach(([id, name]) => sel.add(new Option(name, id)));
    sel.value = S.day;
  }
  function renderPending() {
    const n = S.pendingIds.length;
    $("#pendingTxt").textContent = String(n).padStart(3, "0");
    const b = $("#dlCount"); b.hidden = n === 0; b.textContent = n;
    $("#dlImg").src = n ? "img/b-dl-orange.png" : "img/b-dl-green.png";
  }
  function renderAll() { renderList(); renderGrid(); renderDaySelect(); renderPending(); $("#slDel").disabled = !selInterval; save(); }

  function setMsg(t) { $("#slMsg").textContent = t || ""; }
  function selectDay(id) { S.day = id; if (selInterval && selInterval.day !== id) selInterval = null; }
  function fillEditor(iv) { if (iv) { $("#slStart").value = C.clock(iv[0]); $("#slEnd").value = C.clock(iv[1]); } }

  /* ---------------- Interactions : liste de gauche ---------------- */
  const phList = $("#phList");
  phList.addEventListener("click", e => {
    const it = e.target.closest(".pi"); if (!it || it.querySelector("input")) return;
    S.selectedId = it.dataset.id; selInterval = null; setMsg(""); renderAll();
  });
  phList.addEventListener("keydown", e => { if (e.key === "Enter") { const it = e.target.closest(".pi"); if (it && !it.querySelector("input")) { S.selectedId = it.dataset.id; renderAll(); } } });
  phList.addEventListener("contextmenu", e => {
    e.preventDefault(); noteRightClick();
    const it = e.target.closest(".pi");
    if (it) { S.selectedId = it.dataset.id; selInterval = null; renderAll(); }
    showCtx(e.clientX, e.clientY, it
      ? [["Ajouter", addSchedule], ["Supprimer", deleteSchedule], ["Renommer", () => renderList(S.selectedId)]]
      : [["Ajouter", addSchedule]]);
  });
  function addSchedule() {
    const s = { id: "ph-" + Date.now(), name: "Nouvel élément", existing: false, intervals: C.blankSchedule(), snapshot: { name: "Nouvel élément", intervals: C.blankSchedule() }, saved: false, dirty: true, forced: false };
    S.schedules.push(s); S.selectedId = s.id; selInterval = null;
    log("add", "Nouvelle plage créée"); save(); renderGrid(); renderPending(); renderList(s.id);
  }
  function deleteSchedule() {
    if (S.schedules.length === 1) { toast("Conservez au moins une plage horaire."); return; }
    const i = S.schedules.findIndex(x => x.id === S.selectedId); const gone = S.schedules[i];
    S.schedules.splice(i, 1); S.pendingIds = S.pendingIds.filter(id => id !== gone.id);
    S.selectedId = S.schedules[Math.max(0, i - 1)].id; selInterval = null;
    log("delete", "Plage supprimée : " + gone.name); renderAll();
  }

  /* ---------------- Interactions : grille ---------------- */
  const grid = $("#grid");
  function pickFromEvent(e) {
    const row = e.target.closest(".drow"); if (!row) return null;
    const rail = e.target.closest(".rail"); if (!rail) { selectDay(row.dataset.day); return { day: row.dataset.day, seg: null, rail: false }; }
    const day = row.dataset.day; selectDay(day);
    const segEl = e.target.closest(".seg");
    selInterval = segEl ? { day, index: Number(segEl.dataset.i) } : null;
    if (segEl) fillEditor(cur().intervals[day][selInterval.index]);
    return { day, seg: selInterval, rail: true };
  }
  grid.addEventListener("click", e => { if (e.target.closest(".h")) return; if (pickFromEvent(e)) { setMsg(""); renderGrid(); renderDaySelect(); $("#slDel").disabled = !selInterval; } });
  grid.addEventListener("contextmenu", e => {
    const p = pickFromEvent(e); if (!p || !p.rail) return;
    const at = minuteAt(e); // à calculer avant que la grille soit redessinée
    e.preventDefault(); noteRightClick();
    renderGrid(); renderDaySelect(); $("#slDel").disabled = !selInterval;
    const items = p.seg ? [["Supprimer", deleteInterval]] : [["Ajouter", () => addSliceAt(at)]];
    items.push(["Copier", copyDay], ["Coller", pasteDay]);
    showCtx(e.clientX, e.clientY, items);
  });
  function copyDay() { S.clipboard = C.clone(cur().intervals[S.day] || []); save(); toast("Journée copiée : " + C.DAY_LABEL[S.day] + "."); }
  function pasteDay() {
    if (!S.clipboard) { toast("Copiez d’abord une journée."); return; }
    const s = cur(); s.intervals[S.day] = C.clone(S.clipboard); s.dirty = true; selInterval = null;
    log("copy-paste", "Copier-coller utilisé sur " + C.DAY_LABEL[S.day]); renderAll();
  }

  /* ---------------- Menu contextuel ---------------- */
  function showCtx(x, y, items) {
    const m = $("#ctx"); m.innerHTML = "";
    items.forEach(([label, fn]) => { const b = document.createElement("button"); b.type = "button"; b.role = "menuitem"; b.textContent = label; b.addEventListener("click", () => { hideCtx(); fn(); }); m.appendChild(b); });
    m.hidden = false;
    m.style.left = Math.min(x, innerWidth - 130) + "px"; m.style.top = Math.min(y, innerHeight - 90) + "px";
    m.firstChild.focus();
  }
  function hideCtx() { $("#ctx").hidden = true; }

  // Minute (calée sur l'incrément, vers le bas) correspondant au point cliqué sur la ligne
  function minuteAt(e) {
    const rail = e.target.closest(".rail"); if (!rail) return 0;
    const r = rail.getBoundingClientRect(), st = step();
    const m = Math.floor(((e.clientX - r.left) / r.width) * 1440 / st) * st;
    return Math.max(0, Math.min(1440 - st, m));
  }
  // Clic droit > Ajouter : crée une tranche à l'endroit cliqué. Durée = Fin − Début du formulaire
  // (1 h par défaut), réduite si elle gêne la tranche suivante. On l'ajuste ensuite avec les bords.
  function addSliceAt(start) {
    const st = step(), s = cur(), list = s.intervals[S.day] || [];
    const fs = C.parseTime($("#slStart").value, false), fe = C.parseTime($("#slEnd").value, true);
    let len = fe !== null && fs !== null && fe > fs ? fe - fs : 60;
    len = Math.max(st, Math.ceil(len / st) * st);
    const next = list.map(i => i[0]).filter(x => x > start).sort((a, b) => a - b)[0];
    const end = Math.min(start + len, 1440, next === undefined ? 1440 : next);
    if (end <= start || list.some(i => start >= i[0] && start < i[1])) { toast("Pas de place ici pour une nouvelle tranche."); return; }
    s.intervals[S.day] = C.addInterval(list, [start, end]);
    const k = s.intervals[S.day].findIndex(i => i[0] <= start && i[1] >= end);
    selInterval = k >= 0 ? { day: S.day, index: k } : null;
    s.dirty = true; setMsg(""); fillEditor([start, end]);
    log("slot", "Tranche " + C.range([start, end]) + " ajoutée au clic droit (" + C.DAY_LABEL[S.day] + ")"); renderAll();
  }

  /* ---------------- Étirer une tranche à la souris ---------------- */
  let drag = null;
  grid.addEventListener("pointerdown", e => {
    const h = e.target.closest(".h"); if (!h || e.button !== 0) return;
    const segEl = h.closest(".seg"), rail = h.closest(".rail"), row = h.closest(".drow");
    const day = row.dataset.day, index = Number(segEl.dataset.i), s = cur();
    const list = s.intervals[day];
    e.preventDefault(); selectDay(day); selInterval = { day, index };
    drag = {
      h, segEl, rail, day, index, side: h.dataset.side, s,
      rect: rail.getBoundingClientRect(),
      start: list[index][0], end: list[index][1],
      lo: index > 0 ? list[index - 1][1] : 0,
      hi: index < list.length - 1 ? list[index + 1][0] : 1440,
      moved: false
    };
    h.setPointerCapture(e.pointerId); segEl.classList.add("drag", "sel");
    $("#slDay").value = day; $("#slDel").disabled = false;
  });
  grid.addEventListener("pointermove", e => {
    if (!drag) return;
    const d = drag, st = step();
    let m = Math.round(((e.clientX - d.rect.left) / d.rect.width) * 1440 / st) * st;
    if (d.side === "l") m = Math.max(d.lo, Math.min(m, d.end - st));
    else m = Math.min(d.hi, Math.max(m, d.start + st));
    const iv = d.s.intervals[d.day][d.index];
    if (d.side === "l") iv[0] = m; else iv[1] = m;
    d.moved = true;
    d.segEl.style.left = (iv[0] / 1440 * 100) + "%"; d.segEl.style.width = ((iv[1] - iv[0]) / 1440 * 100) + "%";
    d.segEl.dataset.range = C.range(iv); d.segEl.title = C.range(iv); fillEditor(iv);
  });
  function endDrag() {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) {
      const iv = d.s.intervals[d.day][d.index].slice();
      d.s.intervals[d.day] = C.normalize(d.s.intervals[d.day]);
      const k = d.s.intervals[d.day].findIndex(x => x[0] <= iv[0] && x[1] >= iv[1]);
      selInterval = k >= 0 ? { day: d.day, index: k } : null;
      d.s.dirty = true; log("slot", "Tranche ajustée à la souris : " + C.range(iv) + " (" + C.DAY_LABEL[d.day] + ")");
      setMsg("");
    }
    renderAll();
  }
  grid.addEventListener("pointerup", endDrag);
  grid.addEventListener("pointercancel", endDrag);

  /* ---------------- Éditeur de tranche ---------------- */
  $("#slDay").addEventListener("change", e => { selectDay(e.target.value); renderGrid(); $("#slDel").disabled = !selInterval; });
  function step() { return Number($("#slStep").value); }
  $$("[data-spin]").forEach(b => b.addEventListener("click", () => {
    const inp = $(b.dataset.spin === "start" ? "#slStart" : "#slEnd");
    const allow24 = b.dataset.spin === "end";
    let v = C.parseTime(inp.value, allow24); if (v === null) v = 0;
    v += Number(b.dataset.dir) * step();
    const max = allow24 ? 1440 : 1440 - step(); v = Math.max(0, Math.min(max, v));
    inp.value = C.clock(v === 1440 ? 1440 : v).replace(/^24:00$/, "24:00");
  }));
  // Ajoute la tranche décrite par Jour / Début / Fin / Incrément (bouton Ajouter ou clic droit > Ajouter)
  function addSlice() {
    const r = C.validateSlot($("#slStart").value, $("#slEnd").value, step());
    if (!r.ok) { setMsg(r.message); toast(r.message); return; }
    const s = cur();
    s.intervals[S.day] = C.addInterval(s.intervals[S.day] || [], r.interval);
    s.dirty = true; selInterval = null; setMsg("");
    log("slot", "Tranche " + C.range(r.interval) + " ajoutée (" + C.DAY_LABEL[S.day] + ")"); renderAll();
  }
  $("#slAdd").addEventListener("click", addSlice);
  $("#slDel").addEventListener("click", deleteInterval);
  function deleteInterval() {
    if (!selInterval) { toast("Sélectionnez d’abord une tranche."); return; }
    const s = cur(); const list = s.intervals[selInterval.day]; const iv = list[selInterval.index]; if (!iv) return;
    s.intervals[selInterval.day] = C.removeInterval(list, iv); s.dirty = true; selInterval = null;
    log("slot", "Tranche supprimée"); renderAll();
  }

  /* ---------------- Validation ---------------- */
  function check(item, intervals) {
    const pid = C.classify(item.name);
    if (!pid) return { pid: null, valid: false, issues: ["Le nom de la plage ne permet pas d’identifier le profil concerné (sécurité, magasiniers ou bibliothécaires)."] };
    const r = C.compareProfile(intervals, pid);
    return { pid, valid: r.valid, issues: r.issues.map(i => i.text) };
  }
  function commit(item, forced) {
    item.snapshot = { name: item.name, intervals: C.clone(item.intervals) };
    item.saved = true; item.dirty = false; item.forced = forced;
    if (!S.pendingIds.includes(item.id)) S.pendingIds.push(item.id);
    log(forced ? "validation-forced" : "validation", (forced ? "Validation maintenue malgré un écart : " : "Plage conforme validée : ") + item.name);
    renderAll(); toast(forced ? "Plage validée avec réserve — écart mémorisé." : "Plage validée — modification en attente d’envoi.");
  }
  $("#okBtn").addEventListener("click", () => {
    const item = cur();
    if (!item.dirty && item.saved) { toast("Aucune modification à valider sur cette plage."); return; }
    const r = check(item, item.intervals);
    if (r.valid) { commit(item, false); return; }
    pendingForce = item;
    log("deviation", "Écart détecté sur « " + item.name + " » : " + r.issues.slice(0, 3).join(" | "));
    $("#coMsg").textContent = r.issues.slice(0, 3).join(" • ") + (r.issues.length > 3 ? " • …" : "") + " — Voulez-vous valider cette plage malgré cet écart avec la mission ?";
    modal($("#dlgCoherence"));
  });
  $("#coBack").addEventListener("click", () => { pendingForce = null; $("#dlgCoherence").close(); });
  $("#coForce").addEventListener("click", () => { $("#dlgCoherence").close(); if (pendingForce) commit(pendingForce, true); pendingForce = null; });
  $("#koBtn").addEventListener("click", () => {
    const item = cur();
    if (!item.dirty) { toast("Aucune modification à annuler."); return; }
    item.name = item.snapshot.name; item.intervals = C.clone(item.snapshot.intervals); item.dirty = false; selInterval = null;
    log("cancel", "Modifications annulées sur « " + item.name + " »"); renderAll(); toast("Modifications annulées.");
  });

  /* ---------------- Téléchargement ---------------- */
  $("#dlBtn").addEventListener("click", e => { e.stopPropagation(); const m = $("#dlMenu"); m.hidden = !m.hidden; });
  $$("[data-dl]").forEach(b => b.addEventListener("click", () => {
    $("#dlMenu").hidden = true;
    const a = b.dataset.dl;
    if (a === "full") {
      log("critical", "Tentative de téléchargement de la base complète — bloquée");
      const scr = $("#smiScreen"); scr.classList.add("quake");
      setTimeout(() => { scr.classList.remove("quake"); modal($("#dlgBase")); }, 900);
      return;
    }
    if (a === "stop") { toast("Aucun téléchargement en cours."); return; }
    if (!S.pendingIds.length) { toast("Aucune modification validée à envoyer."); return; }
    S.deployed = true; S.pendingIds = []; log("deploy", "Dernières modifications envoyées");
    renderPending(); save(); buildReport(); modal($("#dlgReport"));
  }));

  /* ---------------- Résultats, rapport, situations ---------------- */
  function finals() {
    return C.PROFILE_ORDER.map(pid => {
      const cands = S.schedules.filter(s => s.saved && C.classify(s.snapshot.name) === pid);
      const best = cands.find(s => C.compareProfile(s.snapshot.intervals, pid).valid) || cands[0] || null;
      return { pid, item: best, res: best ? C.compareProfile(best.snapshot.intervals, pid) : null };
    });
  }
  function buildReport() {
    const f = finals(); const ok = f.every(x => x.res && x.res.valid);
    const st = $("#rpStatus"); st.textContent = ok ? "Mission réussie" : "Écarts à revoir"; st.className = ok ? "ok" : "ko";
    const cards = f.map(x => {
      const p = C.PROFILES[x.pid];
      const status = x.res ? (x.res.valid ? "Conforme" : "Écart conservé") : "Plage absente";
      const detail = x.res ? (x.res.valid ? "Jours et créneaux conformes à la mission." : x.res.issues.map(i => i.text).join(" • ")) : "Aucune plage envoyée n’est identifiable pour ce profil.";
      return '<article class="rc"><h3>' + esc(p.short) + '</h3><strong class="' + (x.res && x.res.valid ? "good" : "bad") + '">' + status + "</strong><p>" + esc(detail) + "</p></article>";
    }).join("");
    const keys = ["deviation", "validation-forced", "hint", "critical"];
    const ev = S.journal.filter(j => keys.includes(j.type));
    const li = ev.length ? ev.map(j => "<li><b>" + new Date(j.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + "</b> — " + esc(j.message) + "</li>").join("") : "<li>Aucun écart ni aide enregistrés.</li>";
    $("#rpBody").innerHTML =
      '<p><b>Déploiement :</b> ' + (S.deployed ? "dernières modifications envoyées" : "non effectué") + '</p><div class="cards">' + cards + '</div>' +
      '<section class="rp-sec"><h3>Journal pédagogique</h3><ul>' + li + '</ul></section>' +
      '<section class="rp-sec"><h3>Mes notes</h3><div class="rp-notes">' + (esc(S.notes.trim()) || "Aucune note saisie.") + "</div></section>";
  }
  $("#rpScen").addEventListener("click", () => { $("#dlgReport").close(); buildScenarios(); modal($("#dlgScen")); });

  function authorizedFor(pid, day, minutes) {
    const x = finals().find(f => f.pid === pid);
    return !!(x && x.item && C.isAuthorized(x.item.snapshot.intervals, day, minutes));
  }
  function buildScenarios() {
    const box = $("#scBody"); box.innerHTML = "";
    C.SCENARIOS.forEach(sc => {
      const div = document.createElement("div"); div.className = "sc";
      div.innerHTML = "<p>" + esc(sc.text) + '</p><div class="ans"><button type="button" data-a="1">Autorisé</button><button type="button" data-a="0">Refusé</button></div><div class="res" aria-live="polite"></div>';
      const res = $(".res", div);
      const reveal = ans => {
        const real = authorizedFor(sc.profile, sc.day, sc.minutes);
        const expected = C.expectedAnswer(sc);
        const right = ans === expected;
        const t = (right ? "Bonne prédiction. " : "Pas tout à fait. ") + "Selon la demande du client : " + (expected ? "autorisé" : "refusé") + ". Selon vos plages envoyées : " + (real ? "autorisé" : "refusé") + (real === expected ? "." : " — vos plages s’écartent de la mission pour ce cas.");
        res.textContent = t; res.className = "res " + (right && real === expected ? "good" : "bad");
        $$("button", div).forEach(b => { b.disabled = true; });
        S.answers[sc.id] = { answer: ans, expected, real }; log("scenario", sc.text + " → " + (ans ? "autorisé" : "refusé")); save();
      };
      $$("button", div).forEach(b => b.addEventListener("click", () => reveal(b.dataset.a === "1")));
      box.appendChild(div);
    });
  }

  /* ---------------- Démarrage ---------------- */
  buildAxis();
  show("missionScreen");
})();
