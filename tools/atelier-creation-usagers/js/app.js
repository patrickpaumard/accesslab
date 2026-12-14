/* Atelier Création d'usagers — application (interface + parcours) */
(function () {
  "use strict";
  const C = window.UsrCore;
  const KEY = new URLSearchParams(location.search).has("e2e") ? "usr-atelier-e2e" : "usr-atelier-v1";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- État ---------------- */
  function fresh() { return { notes: "", usagers: [], draft: null, journal: [], autoReport: false }; }
  function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && Array.isArray(s.usagers) ? s : fresh(); } catch (e) { return fresh(); } }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* stockage indisponible */ } }
  function log(type, message) { S.journal.push({ at: Date.now(), type, message }); save(); }
  function newDraft() { return { id: null, nom: "", prenom: "", code: "", matricule: "", type: C.DEFAULT_TYPE, crise: C.DEFAULT_CRISE, debut: C.fmtDateDash(Date.now()), fin: "", cip: C.DEFAULT_CIP, mehs: C.DEFAULT_MEHS, ctu: C.DEFAULT_CONF, confirmes: [], droits: [], rows: [], created: Date.now(), dirty: false }; }
  function ensureRows(d) { if (!d.type) d.type = C.DEFAULT_TYPE; if (!d.crise) d.crise = C.DEFAULT_CRISE; if (d.debut === undefined) d.debut = C.fmtDateDash(d.created || Date.now()); if (d.fin === undefined) d.fin = ""; if (d.cip === undefined) d.cip = C.DEFAULT_CIP; if (!d.mehs) d.mehs = C.DEFAULT_MEHS; if (!d.ctu) d.ctu = C.DEFAULT_CONF; if (!Array.isArray(d.confirmes)) d.confirmes = []; if (!Array.isArray(d.rows)) d.rows = (d.droits || []).map(id => ({ droit: id })); }
  function syncDroits(d) { ensureRows(d); d.droits = [...new Set(d.rows.map(r => r.droit).filter(Boolean))]; }
  const emptyRows = d => (d.rows || []).filter(r => !r.droit).length;
  const othersCodes = () => S.usagers.filter(u => u.id !== (S.draft && S.draft.id)).map(u => u.code);

  /* ---------------- Utilitaires UI ---------------- */
  function show(id) { ["missionScreen", "loginScreen", "smiScreen"].forEach(x => { $("#" + x).hidden = x !== id; }); $("#notesBtn").hidden = id === "missionScreen"; if (id === "missionScreen") closeDrawer(); }
  function modal(d) { if (!d.open) d.showModal(); }
  let toastTimer;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3400); }
  function deny(name) { $("#deniedName").textContent = name; modal($("#dlgDenied")); log("denied", "Accès refusé : " + name); }
  function tickClock() {
    const d = new Date();
    const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(d);
    const time = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    $$(".cdate").forEach(e => { e.textContent = date; }); $$(".ctime").forEach(e => { e.textContent = time; });
  }
  setInterval(tickClock, 15000); tickClock();

  /* ---------------- Consignes repliables ---------------- */
  $("#reqAll").addEventListener("click", () => {
    const items = $$("#reqList .req-item"); const open = !items.every(d => d.open);
    items.forEach(d => { d.open = open; });
    $("#reqAll").textContent = open ? "Tout replier" : "Tout déplier"; $("#reqAll").setAttribute("aria-pressed", String(open));
  });
  $("#reqList").addEventListener("toggle", () => {
    const all = $$("#reqList .req-item").every(d => d.open);
    $("#reqAll").textContent = all ? "Tout replier" : "Tout déplier"; $("#reqAll").setAttribute("aria-pressed", String(all));
  }, true);

  /* ---------------- Mission → connexion ---------------- */
  $("#startBtn").addEventListener("click", () => { show("loginScreen"); $("#loginId").focus(); });
  $("#loginForm").addEventListener("submit", e => {
    e.preventDefault();
    if ($("#loginId").value.trim() && $("#loginPwd").value) {
      $("#loginError").textContent = ""; log("login", "Connexion réussie"); show("smiScreen"); showDashboard();
    } else { $("#loginError").textContent = "Renseignez les deux champs pour accéder à la simulation."; log("login-fail", "Connexion incomplète"); }
  });

  /* ---------------- Tiroir Mission & notes ---------------- */
  function renderDrawer() {
    $("#notes").value = S.notes;
    $("#dwUsers").innerHTML = S.usagers.length
      ? S.usagers.map(u => "<li><b>" + esc(u.nom + " " + u.prenom) + "</b> — " + esc((C.TYPE_BY_ID[u.type] || C.TYPES[0]).name) + " — code " + esc(u.code) + " — " + (u.droits.length ? esc(u.droits.map(d => C.DROIT_NAME[d]).join(", ")) : "aucun droit") + "</li>").join("")
      : "<li>Aucun usager enregistré pour l’instant.</li>";
  }
  function openDrawer() { renderDrawer(); $("#drawer").hidden = false; }
  function closeDrawer() { $("#drawer").hidden = true; }
  $("#notesBtn").addEventListener("click", openDrawer);
  $("#dwClose").addEventListener("click", closeDrawer);
  $("#notes").addEventListener("input", e => { S.notes = e.target.value; save(); });
  $("#reportBtn").addEventListener("click", () => { closeDrawer(); buildReport(); modal($("#dlgReport")); });
  $("#restartBtn").addEventListener("click", () => {
    if (confirm("Recommencer la mission ? Les usagers créés et vos notes seront effacés.")) { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } location.reload(); }
  });

  /* ---------------- Clics génériques ---------------- */
  document.addEventListener("click", e => {
    const d = e.target.closest("[data-denied]");
    if (d) { e.preventDefault(); deny(d.dataset.denied); return; }
    const c = e.target.closest("[data-close]"); if (c) c.closest("dialog").close();
    if (e.target.closest("[data-mission]")) { e.target.closest("dialog").close(); openDrawer(); }
  });
  $("#dlBtn").dataset.denied = "Téléchargement des modifications";
  $("#pendingBtn").addEventListener("click", () => toast("Aucune modification en attente."));

  /* ---------------- Menu SMI ---------------- */
  function closeMenus() { $("#mainMenu").hidden = true; $("#hoursSub").hidden = true; $("#hoursBtn").setAttribute("aria-expanded", "false"); }
  function showDashboard() { $("#dashboard").hidden = false; $("#udView").hidden = true; closeMenus(); }
  $("#burger").addEventListener("click", () => { const m = $("#mainMenu"); const open = m.hidden; closeMenus(); m.hidden = !open; });
  $("#hoursBtn").addEventListener("click", () => { const s = $("#hoursSub"); s.hidden = !s.hidden; $("#hoursBtn").setAttribute("aria-expanded", String(!s.hidden)); });
  function leaveForm(then) {
    if (S.draft && S.draft.dirty && !confirm("Abandonner la saisie en cours ? Les modifications non validées seront perdues.")) return;
    if (S.draft && S.draft.dirty) log("abandon", "Saisie abandonnée sans validation");
    S.draft = null; save(); then();
  }
  $("#homeBtn").addEventListener("click", () => { if (!$("#udView").hidden) leaveForm(showDashboard); else showDashboard(); });

  /* ---------------- Fiche « Détails usager » ---------------- */
  function openForm(draft) {
    closeMenus(); $("#dashboard").hidden = true; $("#udView").hidden = false;
    S.draft = draft || S.draft || newDraft(); selectTab("id"); renderForm(); $("#fNom").focus();
  }
  $("#tileCreate").addEventListener("click", () => { S.draft = newDraft(); log("nav", "Ouverture de « Créer un usager »"); openForm(S.draft); });

  function renderForm() {
    const d = S.draft;
    $("#fNom").value = d.nom; $("#fPre").value = d.prenom; $("#fCod").value = d.code; $("#fMat").value = d.matricule;
    ensureRows(d);
    $("#fTyp").innerHTML = C.TYPES.map(t => '<option value="' + t.id + '"' + (d.type === t.id ? " selected" : "") + ">" + esc(t.name) + "</option>").join("");
    $("#fCri").innerHTML = C.CRISES.map(c => '<option value="' + c.id + '"' + (d.crise === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>").join("");
    $("#fDom").innerHTML = C.MEHS.map(m => '<option value="' + m.id + '"' + (d.mehs === m.id ? " selected" : "") + ">" + esc(m.name) + "</option>").join("");
    $("#fCtu").innerHTML = C.CONF_TYPES.map(t => '<option value="' + t + '"' + (d.ctu === t ? " selected" : "") + ">" + t + "</option>").join("");
    $$("[data-k]").forEach(b => b.setAttribute("aria-checked", String(d.confirmes.includes(b.dataset.k))));
    const saved = !!d.id;
    $("#vCre").textContent = C.fmtDateTime(saved && d.savedAt ? d.savedAt : d.created);
    $("#vMod").textContent = saved && d.savedAt ? C.fmtDateTime(d.savedAt) : C.fmtDate(d.created) + " 00:00:00";
    $("#fDeb").value = d.debut; $("#fFin").value = d.fin; $("#fCip").value = d.cip;
    $("#vStatut").textContent = saved ? "Valide" : "Inconnu";
    $("#bloqBtn").hidden = !saved;
    $("#fCod").disabled = saved;
    renderDroits(); updateValidity(); save();
  }
  function updateValidity() {
    const d = S.draft; const code = C.checkCode(d.code, othersCodes());
    $("#codeAlert").hidden = code.ok; $("#codeAlert").title = code.ok ? "" : code.message;
    $("#fCod").classList.toggle("bad", !code.ok && C.clean(d.code) !== "");
    const di = [...C.dateIssues(d), ...C.cipIssues(d)];
    $("#fCip").classList.toggle("bad", C.cipIssues(d).length > 0);
    $("#fDeb").classList.toggle("bad", !C.clean(d.debut) || C.parseDMY(d.debut) === null);
    $("#fFin").classList.toggle("bad", C.clean(d.fin) !== "" && (C.parseDMY(d.fin) === null || di.some(x => x.includes("antérieure"))));
    $("#udOk").classList.toggle("valid", C.blockingIssues(d, othersCodes()).length === 0 && di.length === 0 && emptyRows(d) === 0);
  }
  function bind(sel, field) { $(sel).addEventListener("input", e => { S.draft[field] = e.target.value; S.draft.dirty = true; updateValidity(); save(); }); }
  $("#fCtu").addEventListener("change", e => { S.draft.ctu = e.target.value; S.draft.dirty = true; updateValidity(); save(); });
  $$("[data-k]").forEach(b => b.addEventListener("click", () => {
    const d = S.draft, k = b.dataset.k, i = d.confirmes.indexOf(k);
    if (i >= 0) d.confirmes.splice(i, 1); else d.confirmes.push(k);
    b.setAttribute("aria-checked", String(d.confirmes.includes(k))); d.dirty = true; updateValidity(); save();
  }));
  $("#fDom").addEventListener("change", e => { S.draft.mehs = e.target.value; S.draft.dirty = true; updateValidity(); save(); });
  $("#fCip").addEventListener("input", e => { S.draft.cip = e.target.value; S.draft.dirty = true; updateValidity(); save(); });
  $("#fDeb").addEventListener("input", e => { S.draft.debut = e.target.value; S.draft.dirty = true; updateValidity(); save(); });
  $("#fFin").addEventListener("input", e => { S.draft.fin = e.target.value; S.draft.dirty = true; updateValidity(); save(); });
  [["Deb", "debut", "#fDeb"], ["Fin", "fin", "#fFin"]].forEach(([k, field, sel]) => {
    const pk = $("#pk" + k);
    $("#dpk" + k).addEventListener("click", () => {
      const ts = C.parseDMY(S.draft[field]);
      if (ts !== null) pk.value = new Date(ts).getFullYear() + "-" + String(new Date(ts).getMonth() + 1).padStart(2, "0") + "-" + String(new Date(ts).getDate()).padStart(2, "0");
      if (pk.showPicker) { try { pk.showPicker(); } catch (e) { $(sel).focus(); } } else $(sel).focus();
    });
    pk.addEventListener("change", () => {
      if (!pk.value) return; const [y, m, d] = pk.value.split("-");
      S.draft[field] = d + "-" + m + "-" + y; $(sel).value = S.draft[field]; S.draft.dirty = true; updateValidity(); save();
    });
  });
  $("#fCri").addEventListener("change", e => { S.draft.crise = e.target.value; S.draft.dirty = true; updateValidity(); save(); });
  $("#fTyp").addEventListener("change", e => { S.draft.type = e.target.value; S.draft.dirty = true; updateValidity(); save(); });
  bind("#fNom", "nom"); bind("#fPre", "prenom"); bind("#fCod", "code"); bind("#fMat", "matricule");

  function selectTab(which) {
    $("#paneId").hidden = which !== "id"; $("#paneDr").hidden = which !== "dr";
    $("#tabId").classList.toggle("on", which === "id"); $("#tabDr").classList.toggle("on", which === "dr");
  }
  $("#tabId").addEventListener("click", () => selectTab("id"));
  $("#tabDr").addEventListener("click", () => { selectTab("dr"); renderDroits(); armHint(); });
  $("#tabId").addEventListener("click", () => clearTimeout(hintTimer));

  /* ---- Onglet « Droits d'accès » : tableau, clic droit > Ajouter, bouton « … » ---- */
  let hintTimer = null, pickRow = null;
  function renderDroits() {
    const d = S.draft; if (!d) return; syncDroits(d);
    const opts = r => '<option value=""' + (r.droit ? "" : " selected") + '></option>' + C.DROITS_LIST.map(x => '<option value="' + x.id + '"' + (r.droit === x.id ? " selected" : "") + ">" + esc(x.name) + "</option>").join("");
    $("#drBody").innerHTML = d.rows.map((r, i) =>
      '<div class="gr" data-i="' + i + '"><span class="n">' + (i + 1) + '</span>' +
      '<span class="cc"><button type="button" class="cbtn" data-denied="Propriété"><span>Formation</span><i></i></button></span>' +
      '<span class="cc"><select class="dsel" data-i="' + i + '" aria-label="Droit d’accès de la ligne ' + (i + 1) + '">' + opts(r) + '</select></span>' +
      '<span class="dots"><button type="button" class="dbtn" data-denied="Choix détaillé du droit d’accès">...</button></span><span></span><span></span>' +
      '<span><button type="button" class="ubtn" data-denied="Monter la ligne">Up</button></span><span><button type="button" class="ubtn" data-denied="Descendre la ligne">Down</button></span><span></span></div>').join("");
  }
  function armHint() {
    clearTimeout(hintTimer);
    if (S.rcSeen || S.hintShown) return;
    hintTimer = setTimeout(() => {
      if (!S.rcSeen && !$("#paneDr").hidden && !$("#udView").hidden) { S.hintShown = true; log("hint", "Indice clic droit affiché après 10 s d’inactivité"); save(); modal($("#dlgHint")); }
    }, 10000);
  }
  function addRow() { const d = S.draft; ensureRows(d); d.rows.push({ droit: null }); d.dirty = true; renderDroits(); updateValidity(); save(); }
  function removeRow(i) { const d = S.draft; d.rows.splice(i, 1); d.dirty = true; renderDroits(); updateValidity(); save(); log("row", "Ligne de droit supprimée"); }
  $("#gridDr").addEventListener("change", e => {
    const sel = e.target.closest(".dsel"); if (!sel) return;
    const i = Number(sel.dataset.i), v = sel.value || null, d = S.draft;
    if (v && d.rows.some((r, k) => k !== i && r.droit === v)) { toast("Ce droit d’accès est déjà attribué à cet usager."); renderDroits(); return; }
    d.rows[i].droit = v; d.dirty = true; renderDroits(); updateValidity(); save();
  });
  $("#gridDr").addEventListener("contextmenu", e => {
    e.preventDefault(); S.rcSeen = true; clearTimeout(hintTimer); save();
    const row = e.target.closest(".gr");
    const items = [["Ajouter", addRow]];
    if (row) items.push(["Supprimer", () => removeRow(Number(row.dataset.i))]);
    showCtx(e.clientX, e.clientY, items);
  });
  $("#udView").addEventListener("pointerdown", () => { if (!$("#paneDr").hidden) armHint(); });
  function showCtx(x, y, items) {
    const m = $("#ctx"); m.innerHTML = "";
    items.forEach(([label, fn]) => { const b = document.createElement("button"); b.type = "button"; b.role = "menuitem"; b.textContent = label; b.addEventListener("click", () => { hideCtx(); fn(); }); m.appendChild(b); });
    m.hidden = false; m.style.left = Math.min(x, innerWidth - 130) + "px"; m.style.top = Math.min(y, innerHeight - 90) + "px"; m.firstChild.focus();
  }
  function hideCtx() { $("#ctx").hidden = true; }
  document.addEventListener("click", e => { if (!e.target.closest("#ctx")) hideCtx(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hideCtx(); });

  /* ---------------- Boutons ✔ ✖ + ---------------- */
  function commit(forced) {
    const d = S.draft; const rec = { id: d.id || "u-" + Date.now(), nom: C.clean(d.nom), prenom: C.clean(d.prenom), code: C.clean(d.code), matricule: C.clean(d.matricule), type: d.type || C.DEFAULT_TYPE, crise: d.crise || C.DEFAULT_CRISE, debut: C.clean(d.debut), fin: C.clean(d.fin), cip: C.clean(d.cip), mehs: d.mehs || C.DEFAULT_MEHS, ctu: d.ctu || C.DEFAULT_CONF, confirmes: [...(d.confirmes || [])].sort(), droits: [...d.droits], created: d.created, forced: !!forced };
    const i = S.usagers.findIndex(u => u.id === rec.id);
    if (i >= 0) S.usagers[i] = rec; else S.usagers.push(rec);
    d.id = rec.id; d.dirty = false;
    const t = new Date(); t.setSeconds(0, 0); d.savedAt = t.getTime();   // SMI affiche l'heure de l'enregistrement, secondes à 00 (capture)
    log(forced ? "validation-forced" : "validation", (forced ? "Usager enregistré sans droit d’accès : " : "Usager enregistré : ") + rec.nom + " " + rec.prenom + " (code " + rec.code + ")");
    renderForm();
    toast("Usager enregistré (" + S.usagers.length + " au total).");
    if (S.usagers.length >= C.REQUIRED_COUNT && !S.autoReport) { S.autoReport = true; save(); buildReport(); modal($("#dlgReport")); }
  }
  $("#udOk").addEventListener("click", () => {
    const d = S.draft; if (!d) return;
    if (!d.dirty && d.id) { toast("Aucune modification à valider."); return; }
    const issues = C.blockingIssues(d, othersCodes());
    issues.push(...C.dateIssues(d), ...C.cipIssues(d));
    if (emptyRows(d)) issues.push("Une ligne de l’onglet « Droits d’accès » n’a pas de droit : choisissez-le avec le bouton « … » ou supprimez la ligne (clic droit).");
    if (issues.length) {
      $("#isList").innerHTML = issues.map(i => "<li>" + esc(i) + "</li>").join("");
      log("blocked", "Enregistrement refusé : " + issues.join(" | ")); modal($("#dlgIssues")); return;
    }
    if (!d.droits.length) {
      $("#coMsg").textContent = "Cet usager n’appartient à aucun droit d’accès : il ne pourra ouvrir aucune porte. Voulez-vous l’enregistrer malgré tout ? (Onglet « Droits d’accès » : clic droit > Ajouter, puis « … ».)";
      log("deviation", "Usager sans droit d’accès soumis à validation"); modal($("#dlgCoherence")); return;
    }
    commit(false);
  });
  $("#coBack").addEventListener("click", () => { $("#dlgCoherence").close(); selectTab("dr"); });
  $("#coForce").addEventListener("click", () => { $("#dlgCoherence").close(); commit(true); });
  $("#udNew").addEventListener("click", () => {
    if (S.draft && S.draft.dirty && !confirm("Abandonner la saisie en cours pour créer un nouvel usager ?")) return;
    S.draft = newDraft(); selectTab("id"); renderForm(); $("#fNom").focus();
  });
  $("#udKo").addEventListener("click", () => leaveForm(showDashboard));

  /* ---------------- Rapport ---------------- */
  function buildReport() {
    const r = C.evaluate(S.usagers);
    const st = $("#rpStatus");
    st.textContent = r.success ? "Mission réussie" : (S.usagers.length ? "À compléter ou corriger" : "Aucun usager"); st.className = r.success ? "ok" : "ko";
    const cards = r.rows.map(x => {
      const u = x.usager;
      const droits = u.droits.length ? u.droits.map(d => C.DROIT_NAME[d]).join(", ") : "aucun";
      return '<article class="rc"><h3>' + esc(u.nom + " " + u.prenom) + '</h3><strong class="' + (x.ok ? "good" : "bad") + '">' + (x.ok ? "Conforme" : "Écart") + '</strong>' +
        '<p>Type usager : ' + esc((C.TYPE_BY_ID[u.type] || C.TYPES[0]).name) + ' (' + esc((C.TYPE_BY_ID[u.type] || C.TYPES[0]).contract) + ')<br>Validité : du ' + esc(u.debut || "—") + (u.fin ? " au " + esc(u.fin) : " (sans date de fin)") + '<br>Etat crise : ' + esc((C.CRISE_BY_ID[u.crise] || C.CRISES[0]).name) + '<br>Clavier CIP : ' + (u.cip ? esc(u.cip) : "—") + '<br>Domaine ME/HS : ' + esc((C.MEHS_BY_ID[u.mehs] || C.MEHS[0]).name) + '<br>Confirmation de passage : type ' + esc(u.ctu || C.DEFAULT_CONF) + " ; confirme les types : " + ((u.confirmes || []).length ? esc(u.confirmes.join(", ")) : "aucun") + '<br>Code logique : <b>' + esc(u.code) + '</b><br>Matricule : ' + (u.matricule ? esc(u.matricule) : "—") + '<br>Droits d’accès : ' + esc(droits) + (x.ok ? "" : '<br><i>' + esc(x.issues.join(" ")) + "</i>") + "</p></article>";
    }).join("");
    const codesOk = r.rows.every(x => !x.issues.some(i => /code logique/i.test(i)));
    const li = [
      "<li>" + (r.countOk ? "✔" : "✖") + " " + S.usagers.length + " usager(s) enregistré(s) sur " + C.REQUIRED_COUNT + " attendus.</li>",
      "<li>" + (codesOk ? "✔ Codes logiques alphanumériques et uniques." : "✖ Un code logique est invalide ou en double.") + "</li>",
      "<li>" + (r.missingDroits.length ? "✖ Droit(s) non utilisé(s) : " + esc(r.missingDroits.join(", ")) + "." : "✔ Les trois droits d’accès sont utilisés.") + "</li>"
    ].join("");
    const dev = S.journal.filter(j => ["deviation", "validation-forced", "blocked"].includes(j.type));
    const jl = dev.length ? dev.map(j => "<li><b>" + new Date(j.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + "</b> — " + esc(j.message) + "</li>").join("") : "<li>Aucun écart enregistré.</li>";
    $("#rpBody").innerHTML = '<div class="cards">' + (cards || "<p class='muted'>Aucun usager enregistré pour l’instant.</p>") + '</div>' +
      '<section class="rp-sec"><h3>Bilan</h3><ul>' + li + '</ul></section>' +
      '<section class="rp-sec"><h3>Journal pédagogique</h3><ul>' + jl + '</ul></section>' +
      '<section class="rp-sec"><h3>Mes notes</h3><div class="rp-notes">' + (esc(S.notes.trim()) || "Aucune note saisie.") + "</div></section>";
  }

  /* ---------------- Démarrage ---------------- */
  show("missionScreen");
})();
