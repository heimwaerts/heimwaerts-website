// Klick-Demo auf heimwaerts-app.ch: ein kleines Handy mit Übersicht, Checkliste und Budget.
// Nur Beispieldaten, nichts wird gespeichert oder verschickt.
(function () {
  const wurzel = document.getElementById('proto');
  const datenEl = document.getElementById('demo-daten');
  if (!wurzel || !datenEl) return;
  const T = JSON.parse(datenEl.textContent);
  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PFAD = {
    haus: 'M3 11 L12 3.5 L21 11 M5.5 9 V20 H18.5 V9 M10 20 V14.5 H14 V20',
    liste: 'M5 4.5 H19 V20 H5 Z M8.5 9.5 H15.5 M8.5 13 H15.5 M8.5 16.5 H12.5',
    geld: 'M4 7 H18 A2 2 0 0 1 20 9 V17 A2 2 0 0 1 18 19 H4 Z M4 7 V6.5 A2.5 2.5 0 0 1 6.5 4 H16 M15.5 13 H17',
    haken: 'M5 12.5 L10 17.5 L19 7',
    pfeil: 'M9 6 L15 12 L9 18',
  };
  const svg = (n, gr) =>
    `<svg width="${gr}" height="${gr}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PFAD[n]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const ersetze = (s, w) => s.replace(/\{(\w+)\}/g, (_, k) => w[k]);
  const chf = (n) =>
    'CHF ' +
    Math.round(Math.abs(n))
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '’');

  // Zeitachse: Umzug in 35 Tagen ab heute
  const TAG = 86400000;
  const heute = new Date();
  heute.setHours(12, 0, 0, 0);
  const UMZUG_IN = 35;
  const umzug = new Date(heute.getTime() + UMZUG_IN * TAG);
  const datumKurz = (d) => String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.';

  // Zustand
  const START_ERLEDIGT = [0];
  const erledigt = new Set(START_ERLEDIGT);
  let tab = 0;
  let zeitraum = 0;
  const A = T.app;
  const anzahl = A.aufgaben.length;

  wurzel.innerHTML = `
<div class="p-screen" data-welt="0">
  <div class="p-grund" aria-hidden="true"><span></span><span></span><span></span></div>
  <div class="p-status" aria-hidden="true"><span>9:41</span><span class="p-demo">${esc(A.demo)}</span></div>
  <div class="p-seiten"><div class="p-band">
    <section class="p-seite" data-i="0" aria-label="${esc(A.tabs[0])}"></section>
    <section class="p-seite" data-i="1" aria-label="${esc(A.tabs[1])}"></section>
    <section class="p-seite" data-i="2" aria-label="${esc(A.tabs[2])}"></section>
  </div></div>
  <div class="p-konfetti" aria-hidden="true"></div>
  <nav class="p-tabs" role="tablist">
    <span class="p-linse" aria-hidden="true"></span>
    ${['haus', 'liste', 'geld']
      .map(
        (ic, i) =>
          `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 0}">${svg(ic, 20)}<span>${esc(A.tabs[i])}</span></button>`,
      )
      .join('')}
  </nav>
</div>`;

  const screen = wurzel.querySelector('.p-screen');
  const band = wurzel.querySelector('.p-band');
  const seiten = wurzel.querySelectorAll('.p-seite');

  function ring(anteil) {
    const r = 26;
    const u = 2 * Math.PI * r;
    return `<svg class="p-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="p-ring-grund"/><circle cx="32" cy="32" r="${r}" class="p-ring-wert" stroke-dasharray="${u}" stroke-dashoffset="${u * (1 - anteil)}"/></svg><b>${Math.round(anteil * 100)}%</b>`;
  }

  function zeile(i, mitHaken) {
    const [, titel, wann] = A.aufgaben[i];
    const fertig = erledigt.has(i);
    if (!mitHaken) {
      return `<button type="button" class="p-zeile" data-geh="1"><span class="p-kachel">${svg('liste', 16)}</span><span class="p-text"><b>${esc(titel)}</b><small>${esc(wann)}</small></span>${svg('pfeil', 16)}</button>`;
    }
    return `<button type="button" class="p-zeile p-aufgabe${fertig ? ' fertig' : ''}" data-aufgabe="${i}" aria-pressed="${fertig}"><span class="p-check">${svg('haken', 14)}</span><span class="p-text"><b>${esc(titel)}</b><small>${esc(fertig ? A.erledigt : wann)}</small></span></button>`;
  }

  function uebersicht() {
    const n = erledigt.size;
    const offen = A.aufgaben.map((_, i) => i).filter((i) => !erledigt.has(i));
    seiten[0].innerHTML = `
<h3>${esc(A.tabs[0])}</h3><p class="p-unter">${esc(ersetze(A.untertitel, { datum: datumKurz(umzug) }))}</p>
<div class="p-karte p-held"><div><small>${esc(A.bisZumUmzug)}</small><div class="p-zahl">${UMZUG_IN}<span>${esc(A.tage)}</span></div></div><div class="p-ringbox">${ring(n / anzahl)}</div></div>
<div class="p-kacheln"><div class="p-karte"><small>${esc(A.erledigt)}</small><b>${n}/${anzahl}</b></div><div class="p-karte"><small>${esc(A.offen)}</small><b>${anzahl - n}</b></div></div>
<div class="p-kopfzeile"><b>${esc(A.alsNaechstes)}</b><button type="button" class="p-link" data-geh="1">${esc(A.alle)}</button></div>
<div class="p-karte p-liste">${
      offen.length
        ? offen
            .slice(0, 3)
            .map((i) => zeile(i, false))
            .join('')
        : `<p class="p-fertig">${esc(A.allesErledigt)}</p>`
    }</div>`;
  }

  function checkliste() {
    const n = erledigt.size;
    const gruppen = ['vorher', 'tag', 'nachher'];
    seiten[1].innerHTML = `
<h3>${esc(A.tabs[1])}</h3>
<div class="p-karte"><div class="p-kopfzeile"><b>${esc(n === anzahl ? A.allesErledigt : A.fortschritt)}</b><span class="p-wert">${esc(ersetze(A.von, { a: n, b: anzahl }))}</span></div><div class="p-balken"><span style="width:${(n / anzahl) * 100}%"></span></div></div>
${gruppen
  .map(
    (g) =>
      `<p class="p-gruppe">${esc(A.gruppen[g])}</p><div class="p-karte p-liste">${A.aufgaben
        .map((a, i) => (a[0] === g ? zeile(i, true) : ''))
        .join('')}</div>`,
  )
  .join('')}`;
  }

  // Kontoverlauf: Lohn am 25., Miete am 1., Umzugsfirma am Umzugstag
  function verlauf(tage) {
    let stand = 3000;
    const punkte = [[0, stand]];
    const zahlungen = [];
    for (let t = 1; t <= tage; t++) {
      const d = new Date(heute.getTime() + t * TAG);
      let aenderung = 0;
      if (d.getDate() === 25) {
        aenderung += A.posten[0][1];
        zahlungen.push([d, A.posten[0][0], A.posten[0][1]]);
      }
      if (d.getDate() === 1) {
        aenderung += A.posten[1][1];
        zahlungen.push([d, A.posten[1][0], A.posten[1][1]]);
      }
      if (t === UMZUG_IN) {
        aenderung += A.posten[2][1];
        zahlungen.push([d, A.posten[2][0], A.posten[2][1]]);
      }
      if (aenderung) {
        punkte.push([t, stand]);
        stand += aenderung;
        punkte.push([t, stand]);
      }
    }
    punkte.push([tage, stand]);
    return { punkte, zahlungen, ende: stand };
  }

  function budget() {
    const tage = zeitraum === 0 ? 30 : 90;
    const v = verlauf(tage);
    const B = 260;
    const H = 120;
    const max = Math.max(...v.punkte.map((p) => p[1])) * 1.1;
    const x = (t) => (t / tage) * B;
    const y = (w) => H - (Math.max(0, w) / max) * H;
    const linie = v.punkte.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join(' ');
    const flaeche = linie + ` L${B} ${H} L0 ${H} Z`;
    const mitte = new Date(heute.getTime() + (tage / 2) * TAG);
    const ende = new Date(heute.getTime() + tage * TAG);
    seiten[2].innerHTML = `
<h3>${esc(A.tabs[2])}</h3>
<div class="p-karte p-held p-budget"><div><small>${esc(ersetze(A.inZeit, { zeit: A.zeiten[zeitraum] }))}</small><div class="p-zahl p-chf">${chf(v.ende)}</div><small class="p-klein">${esc(A.kontostand)}: CHF 3’000</small></div></div>
<p class="p-gruppe">${esc(A.verlauf)}</p>
<div class="p-segment" role="group">${A.zeitKurz.map((z, i) => `<button type="button" data-zeit="${i}" aria-pressed="${i === zeitraum}">${esc(z)}</button>`).join('')}</div>
<div class="p-karte p-diagramm">
  <svg viewBox="-4 -8 ${B + 8} ${H + 16}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="p-verlauf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2EC4B6" stop-opacity="0.35"/><stop offset="1" stop-color="#2EC4B6" stop-opacity="0"/></linearGradient></defs>
    <line x1="0" y1="${H}" x2="${B}" y2="${H}" class="p-achse"/>
    <path d="${flaeche}" class="p-flaeche" fill="url(#p-verlauf)"/>
    <path d="${linie}" class="p-linie" pathLength="1"/>
  </svg>
  <div class="p-achsen"><span>${esc(A.heute)}</span><span>${datumKurz(mitte)}</span><span>${datumKurz(ende)}</span></div>
</div>
<p class="p-gruppe">${esc(A.zahlungen)}</p>
<div class="p-karte p-liste">${v.zahlungen
      .slice(0, 4)
      .map(
        (z) =>
          `<div class="p-zeile p-zahlung"><span class="p-kachel ${z[2] > 0 ? 'plus' : 'minus'}">${svg('geld', 16)}</span><span class="p-text"><b>${esc(z[1])}</b><small>${datumKurz(z[0])}</small></span><span class="p-betrag ${z[2] > 0 ? 'plus' : ''}">${z[2] > 0 ? '+' : '−'} ${chf(z[2]).replace('CHF ', '')}</span></div>`,
      )
      .join('')}</div>`;
    if (!ruhig) {
      const l = seiten[2].querySelector('.p-linie');
      const f = seiten[2].querySelector('.p-flaeche');
      l.classList.remove('zeichnen');
      f.classList.remove('zeichnen');
      void l.getBoundingClientRect();
      l.classList.add('zeichnen');
      f.classList.add('zeichnen');
    }
  }

  function alles() {
    uebersicht();
    checkliste();
    budget();
  }

  function zeigeTab(i, still) {
    const alt = tab;
    tab = Math.max(0, Math.min(2, i));
    band.style.transform = `translateX(${-tab * 100}%)`;
    screen.dataset.welt = String(tab);
    wurzel.querySelectorAll('.p-tabs button').forEach((b, j) => b.setAttribute('aria-selected', String(j === tab)));
    screen.style.setProperty('--tab', String(tab));
    if (tab === 2 && (alt !== 2 || still === false)) budget();
    seiten[tab].scrollTop = 0;
  }

  function konfetti() {
    if (ruhig) return;
    const box = wurzel.querySelector('.p-konfetti');
    const farben = ['#2EC4B6', '#FFC857', '#FF7A6B', '#5AA9E6', '#8E7CF0'];
    box.innerHTML = '';
    for (let k = 0; k < 28; k++) {
      const s = document.createElement('span');
      s.style.left = 10 + Math.random() * 80 + '%';
      s.style.background = farben[k % farben.length];
      s.style.animationDelay = Math.random() * 0.3 + 's';
      s.style.setProperty('--dx', (Math.random() * 120 - 60).toFixed(0) + 'px');
      s.style.setProperty('--dr', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      box.appendChild(s);
    }
    setTimeout(function () {
      box.innerHTML = '';
    }, 2200);
  }

  wurzel.addEventListener('click', function (e) {
    const t = e.target.closest('button');
    if (!t || !wurzel.contains(t)) return;
    if (t.dataset.tab !== undefined) zeigeTab(Number(t.dataset.tab));
    else if (t.dataset.geh !== undefined) zeigeTab(Number(t.dataset.geh));
    else if (t.dataset.zeit !== undefined) {
      zeitraum = Number(t.dataset.zeit);
      budget();
    } else if (t.dataset.aufgabe !== undefined) {
      const i = Number(t.dataset.aufgabe);
      const warFertig = erledigt.size === anzahl;
      if (erledigt.has(i)) erledigt.delete(i);
      else erledigt.add(i);
      t.classList.toggle('fertig', erledigt.has(i));
      t.classList.add('tipp');
      // kurz warten, damit der Haken sichtbar animiert, dann neu zeichnen
      setTimeout(function () {
        uebersicht();
        const y = seiten[1].scrollTop;
        checkliste();
        seiten[1].scrollTop = y;
      }, 260);
      if (!warFertig && erledigt.size === anzahl) konfetti();
    }
  });

  // Wischen zwischen den Tabs
  let start = null;
  const seitenEl = wurzel.querySelector('.p-seiten');
  seitenEl.addEventListener('pointerdown', function (e) {
    start = { x: e.clientX, y: e.clientY };
  });
  seitenEl.addEventListener('pointerup', function (e) {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) zeigeTab(tab + (dx < 0 ? 1 : -1));
  });
  seitenEl.addEventListener('pointercancel', function () {
    start = null;
  });

  alles();
  zeigeTab(0, true);
  wurzel.classList.add('bereit');
})();
