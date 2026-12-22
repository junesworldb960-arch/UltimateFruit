(() => {
  'use strict';
  const STORE_KEY = 'orbit.megafeatures.v1';
  const THEMES = [
    ['default', 'Default'],
    ['lime', 'Signal Lime'],
    ['cyan', 'Cyber Cyan'],
    ['amber', 'Solar Amber'],
    ['crimson', 'Crimson Nova'],
    ['violet', 'Void Violet'],
    ['mint', 'Mint Fresh'],
    ['arctic', 'Arctic Blue'],
    ['rose', 'Rose Quartz'],
  ];

  const readPrefs = () => {
    try {
      return JSON.parse(window.OrbitStorage?.getItem(STORE_KEY) || '{}') || {};
    } catch {
      return {};
    }
  };
  const writePrefs = (p) => {
    try {
      window.OrbitStorage?.setItem(STORE_KEY, JSON.stringify(p));
    } catch {}
  };

  let prefs = readPrefs();
  if (prefs.theme && prefs.theme !== 'default') {
    document.body.dataset.orbitTheme = prefs.theme;
  }

  function applyCompact(on) {
    const lib = document.getElementById('library');
    if (lib) lib.classList.toggle('omf-compact', !!on);
  }

  function collectActions() {
    const cards = [...document.querySelectorAll('#library [data-id]')];
    const items = cards.map((c) => ({
      title: c.querySelector('h3')?.textContent?.trim() || c.dataset.id,
      meta: c.querySelector('.category')?.textContent?.trim() || 'APP',
      run: () => {
        const href = c.querySelector('.launch')?.getAttribute('href');
        if (href) location.href = href;
      },
    }));
    items.unshift(
      {
        title: 'Player Profile & Switcher',
        meta: 'ACCOUNT',
        run: () => window.NexusAccount?.show?.(),
      },
      {
        title: 'Missions & Cosmetics',
        meta: 'HUB',
        run: () => { location.href = './missions.html'; },
      },
      {
        title: 'Surprise Me (Random World)',
        meta: 'ACTION',
        run: () => launchRandom(),
      },
      {
        title: 'Open Hyper-Suite (10^300 Lab)',
        meta: 'INFINITY',
        run: () => { location.href = './apps/hyper-suite/index.html'; },
      },
    );
    return items;
  }

  function launchRandom() {
    const cards = [...document.querySelectorAll('#library [data-id] .launch')];
    if (!cards.length) return;
    const pick = cards[Math.floor(Math.random() * cards.length)];
    location.href = pick.getAttribute('href');
  }

  let palette = null;
  function openPalette() {
    if (!palette) {
      palette = document.createElement('dialog');
      palette.id = 'omfPalette';
      palette.setAttribute('aria-label', 'Orbit command palette');
      palette.innerHTML = `
        <input id="omfPaletteInput" type="search" placeholder="Jump to any app, tool, or action… (Esc to close)" autocomplete="off" />
        <div id="omfPaletteList"></div>
      `;
      palette.addEventListener('click', (e) => {
        if (e.target === palette) palette.close();
      });
      document.body.append(palette);
      const input = palette.querySelector('#omfPaletteInput');
      const list = palette.querySelector('#omfPaletteList');
      const renderList = () => {
        const q = input.value.trim().toLowerCase();
        const matches = collectActions().filter((it) =>
          (it.title + ' ' + it.meta).toLowerCase().includes(q),
        );
        list.replaceChildren();
        matches.slice(0, 30).forEach((it) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'omf-item';
          b.innerHTML = `<span></span><small></small>`;
          b.firstChild.textContent = it.title;
          b.lastChild.textContent = it.meta;
          b.onclick = () => {
            palette.close();
            it.run();
          };
          list.append(b);
        });
        if (!matches.length) {
          const p = document.createElement('p');
          p.style.cssText = 'color:#8ea4c9;font:500 13px system-ui;margin:8px 2px';
          p.textContent = 'No matching apps or actions.';
          list.append(p);
        }
      };
      input.addEventListener('input', renderList);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          list.querySelector('.omf-item')?.click();
        }
      });
      palette._render = renderList;
    }
    palette._render();
    palette.showModal();
    palette.querySelector('#omfPaletteInput').value = '';
    palette._render();
    palette.querySelector('#omfPaletteInput').focus();
  }

  function openShortcuts() {
    let dlg = document.getElementById('omfShortcuts');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'omfShortcuts';
      dlg.style.cssText =
        'width:min(440px,92vw);padding:20px;border-radius:14px;border:1px solid rgba(126,242,200,.35);background:#0f1626;color:#edf3ff;font:14px/1.5 system-ui';
      dlg.innerHTML = `
        <h3 style="margin:0 0 10px">Orbit Shortcuts</h3>
        <div style="display:grid;gap:6px;font-size:13px">
          <div><kbd>Ctrl/Cmd + K</kbd> — Command Palette</div>
          <div><kbd>/</kbd> — Focus library search</div>
          <div><kbd>R</kbd> — Launch random world</div>
          <div><kbd>?</kbd> — Toggle this shortcuts guide</div>
          <div><kbd>Esc</kbd> — Clear search / close dialogs</div>
        </div>
        <div style="margin-top:14px;text-align:right"><button type="button" id="omfScClose" style="padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:#1b263d;color:#fff;cursor:pointer">Close</button></div>
      `;
      dlg.querySelector('#omfScClose').onclick = () => dlg.close();
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg);
    }
    if (dlg.open) dlg.close();
    else dlg.showModal();
  }

  function mountBar() {
    const lib = document.getElementById('library');
    if (!lib || document.getElementById('orbitMegaBar')) return;
    const bar = document.createElement('div');
    bar.id = 'orbitMegaBar';
    bar.setAttribute('aria-label', 'Orbit quick tools');

    const cmdBtn = document.createElement('button');
    cmdBtn.type = 'button';
    cmdBtn.textContent = '⌘ Command (Ctrl+K)';
    cmdBtn.onclick = openPalette;

    const randBtn = document.createElement('button');
    randBtn.type = 'button';
    randBtn.textContent = '🎲 Random World';
    randBtn.onclick = launchRandom;

    const compactBtn = document.createElement('button');
    compactBtn.type = 'button';
    const syncCompact = () => {
      compactBtn.textContent = prefs.compact ? '▦ Spacious View' : '▤ Compact View';
      applyCompact(prefs.compact);
    };
    compactBtn.onclick = () => {
      prefs.compact = !prefs.compact;
      writePrefs(prefs);
      syncCompact();
    };
    syncCompact();

    const themeSel = document.createElement('select');
    themeSel.setAttribute('aria-label', 'Hub accent theme');
    THEMES.forEach(([id, label]) => {
      const opt = new Option('Theme: ' + label, id);
      themeSel.add(opt);
    });
    themeSel.value = prefs.theme || 'default';
    themeSel.onchange = () => {
      prefs.theme = themeSel.value;
      if (prefs.theme === 'default') delete document.body.dataset.orbitTheme;
      else document.body.dataset.orbitTheme = prefs.theme;
      writePrefs(prefs);
    };

    const helpBtn = document.createElement('button');
    helpBtn.type = 'button';
    helpBtn.textContent = '? Keys';
    helpBtn.onclick = openShortcuts;

    const spacer = document.createElement('span');
    spacer.className = 'omf-spacer';

    const badge = document.createElement('span');
    badge.className = 'omf-badge';
    badge.textContent = '27 WORLDS';

    bar.append(cmdBtn, randBtn, compactBtn, themeSel, helpBtn, spacer, badge);
    lib.parentNode.insertBefore(bar, lib);
  }

  document.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openPalette();
    } else if (!typing && e.key === '?') {
      e.preventDefault();
      openShortcuts();
    } else if (!typing && e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
      launchRandom();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBar, { once: true });
  } else {
    mountBar();
  }
})();
