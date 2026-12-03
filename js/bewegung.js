// Bewegung für heimwaerts-app.ch: Inhalte beim Scrollen einblenden, Handys neigen, Farbgrund mitscrollen.
// Ohne JavaScript oder mit „Bewegung reduzieren“ bleibt alles sichtbar und ruhig.
(function () {
  const html = document.documentElement;

  // Farbkugeln nach der Uhr ausrichten: Auf jeder Seite stehen sie gleich, ein Seitenwechsel ändert den Grund nicht
  const jetzt = Date.now() / 1000;
  [
    ['.k1', 18],
    ['.k2', 21],
    ['.k3', 22],
  ].forEach(function (k) {
    const kugel = document.querySelector('.grund ' + k[0]);
    if (kugel) kugel.style.animationDelay = -(jetzt % (k[1] * 2)) + 's';
  });
  html.classList.remove('ohne-js');

  // Hell / Dunkel: folgt dem Gerät, bis man im Menü selbst wählt
  const themaKnopf = document.querySelector('.thema-zeile');
  const geraetDunkel = window.matchMedia('(prefers-color-scheme: dark)');
  const istDunkel = () => (html.dataset.theme ? html.dataset.theme === 'dark' : geraetDunkel.matches);
  const themaAnzeigen = () => {
    if (themaKnopf) themaKnopf.setAttribute('aria-checked', String(istDunkel()));
  };
  themaAnzeigen();
  geraetDunkel.addEventListener('change', themaAnzeigen);
  if (themaKnopf) {
    themaKnopf.addEventListener('click', function () {
      const neu = istDunkel() ? 'light' : 'dark';
      const wechseln = () => {
        html.dataset.theme = neu;
        themaAnzeigen();
      };
      try {
        localStorage.setItem('hw-thema', neu);
      } catch {
        // ohne Speicher gilt die Wahl nur für diese Seite
      }
      // Sanft überblenden, wo der Browser das kann
      if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.startViewTransition(wechseln);
      } else wechseln();
    });
  }

  // Kopfzeile: sobald man scrollt, schwebt sie als Glas-Leiste mit
  const kopf = document.querySelector('.kopf');
  if (kopf) {
    const pruefen = () => kopf.classList.toggle('schwebt', window.scrollY > 8);
    pruefen();
    window.addEventListener('scroll', pruefen, { passive: true });
  }

  // Menü: schliesst bei Klick daneben, auf einen Link oder mit Esc
  const menue = document.querySelector('.menue');
  if (menue) {
    document.addEventListener('click', function (e) {
      if (!menue.open) return;
      if (!menue.contains(e.target) || e.target.closest('.menue-feld a')) menue.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menue.open) {
        menue.open = false;
        menue.querySelector('summary').focus();
      }
    });
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  html.classList.add('bewegt');

  // Seitenwechsel innerhalb der Webseite: kein Auftritt mehr, Sprachwechsel behält die Scroll-Position
  let intern = false;
  let merkScroll = null;
  try {
    intern = sessionStorage.getItem('hw-intern') === '1';
    merkScroll = sessionStorage.getItem('hw-scroll');
    sessionStorage.removeItem('hw-scroll');
  } catch {
    // Speicher nicht verfügbar: einfach normal starten
  }
  if (!intern) html.classList.add('auftritt');
  if (merkScroll !== null) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const ziel = Number(merkScroll) || 0;
    window.scrollTo(0, ziel);
    // Manche Browser setzen die Position beim Laden nochmals zurück
    requestAnimationFrame(function () {
      if (window.scrollY !== ziel) window.scrollTo(0, ziel);
    });
    window.addEventListener('load', function () {
      if (Math.abs(window.scrollY - ziel) > 2) window.scrollTo(0, ziel);
    });
  }
  document.addEventListener('click', function (e) {
    const link = e.target.closest && e.target.closest('a[href^="/"]');
    if (!link) return;
    try {
      sessionStorage.setItem('hw-intern', '1');
      if (link.closest('.sprachen')) sessionStorage.setItem('hw-scroll', String(window.scrollY));
    } catch {
      // egal
    }
  });

  // Einblenden beim Scrollen, Elemente in einer Reihe leicht versetzt
  let ziele = document.querySelectorAll('main > section > h2, .raster > *, .zwei > *, main > .hinweis, main > .text');
  ziele.forEach(function (el) {
    let geschwister = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.classList.add('zeigen');
    // Nach einem Seitenwechsel ist, was schon im Bild ist, sofort da
    if (intern && el.getBoundingClientRect().top < window.innerHeight) {
      el.classList.add('sofort', 'sichtbar');
    }
    el.style.setProperty('--v', Math.max(0, geschwister) * 90 + 'ms');
  });
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.querySelectorAll('.sofort').forEach(function (el) {
        el.classList.remove('sofort');
      });
    });
  });
  if ('IntersectionObserver' in window) {
    const beobachter = new IntersectionObserver(
      function (eintraege) {
        eintraege.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('sichtbar');
            beobachter.unobserve(e.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    );
    ziele.forEach(function (el) {
      beobachter.observe(el);
    });
  } else {
    ziele.forEach(function (el) {
      el.classList.add('sichtbar');
    });
  }

  // Handys folgen leicht der Maus (nur mit Maus, nicht auf dem Handy)
  let handys = document.querySelector('.handys');
  if (handys && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let hero = document.querySelector('.hero') || document.body;
    hero.addEventListener('pointermove', function (e) {
      let r = handys.getBoundingClientRect();
      let x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      let y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      handys.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      handys.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', function () {
      handys.style.setProperty('--ry', '0deg');
      handys.style.setProperty('--rx', '0deg');
    });
  }

  // Farbgrund gleitet beim Scrollen langsamer mit (Tiefe)
  let grund = document.querySelector('.grund');
  let wartet = false;
  window.addEventListener(
    'scroll',
    function () {
      if (wartet || !grund) return;
      wartet = true;
      requestAnimationFrame(function () {
        grund.style.setProperty('--s', String(window.scrollY));
        wartet = false;
      });
    },
    { passive: true },
  );
})();
