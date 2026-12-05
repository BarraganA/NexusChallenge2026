/* Rol de partidas: vista por equipo y rol completo. Datos en rol-data.js */
(function () {
  const $ = (s) => document.querySelector(s);
  const select = $('#rolTeam');
  const teamView = $('#rolTeamView');
  const allView = $('#rolAllView');
  const body = $('#rolBody');
  const tabs = [...document.querySelectorAll('.rol-tab')];
  if (!select || typeof ROL_TEAMS === 'undefined') return;

  const team = (n) => ROL_TEAMS[n - 1];
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const chip = (n, cls = '') =>
    `<button type="button" class="rol-chip ${cls}" data-team="${n}"><b>${pad(n)}</b>${esc(team(n).name)}</button>`;

  ROL_TEAMS.forEach((t) => {
    const o = document.createElement('option');
    o.value = t.n;
    o.textContent = `${pad(t.n)} · ${t.name}`;
    select.appendChild(o);
  });

  // Rol completo, agrupado por ronda, con el descanso antes de Q19
  let html = '';
  let round = 0;
  ROL_MATCHES.forEach((m) => {
    if (m.q === 'Q19') html += `<tr class="rol-break"><td colspan="4">Descanso · 10:12 – 10:45</td></tr>`;
    if (m.r !== round) { round = m.r; html += `<tr class="rol-round"><td colspan="4">Ronda ${round}</td></tr>`; }
    html += `<tr data-teams="${[...m.blue, ...m.yellow].join(',')}">
      <td class="rol-q">${m.q}</td><td class="rol-time">${m.t}</td>
      <td class="side-blue">${m.blue.map((n) => chip(n, 'blue')).join('')}</td>
      <td class="side-yellow">${m.yellow.map((n) => chip(n, 'yellow')).join('')}</td></tr>`;
  });
  body.innerHTML = html;

  function renderTeam(n) {
    if (!n) {
      teamView.innerHTML = '<p class="rol-empty">Elige tu equipo en la lista para ver sus 6 partidas, su alianza en cada una y a qué hora deben estar en la fila de queueing.</p>';
      return;
    }
    const t = team(n);
    const mine = ROL_MATCHES.filter((m) => m.blue.includes(n) || m.yellow.includes(n));
    const cards = mine.map((m, i) => {
      const isBlue = m.blue.includes(n);
      const own = isBlue ? m.blue : m.yellow;
      const rivals = isBlue ? m.yellow : m.blue;
      const ally = own.find((x) => x !== n);
      const color = isBlue ? 'blue' : 'yellow';
      return `<article class="rol-card ${color}">
        <header><span class="rol-card-n">Partida ${i + 1} de 6</span><span class="rol-card-q">${m.q}</span></header>
        <div class="rol-card-times">
          <div><small>Hora aprox.</small><b>${m.t}</b></div>
          <div><small>En queueing a más tardar</small><b>${m.queue}</b></div>
        </div>
        <div class="rol-card-alliance">Alianza <b>${isBlue ? 'AZUL' : 'AMARILLA'}</b> · lleven la bandera ${isBlue ? 'azul' : 'amarilla'}</div>
        <div class="rol-card-row"><small>Su aliado</small>${chip(ally, color)}</div>
        <div class="rol-card-row"><small>Rivales</small><div class="rol-chips">${rivals.map((x) => chip(x, isBlue ? 'yellow' : 'blue')).join('')}</div></div>
      </article>`;
    }).join('');
    teamView.innerHTML = `
      <div class="rol-team-head">
        <b class="rol-team-num">${pad(n)}</b>
        <div><h3>${esc(t.name)}</h3><p>${esc(t.school)} · División ${t.div} · NXC26-${String(n).padStart(4, '0')}</p></div>
      </div>
      <div class="rol-cards">${cards}</div>`;
  }

  function highlight(n) {
    body.querySelectorAll('tr[data-teams]').forEach((tr) => {
      tr.classList.toggle('is-mine', !!n && tr.dataset.teams.split(',').includes(String(n)));
    });
    body.querySelectorAll('.rol-chip').forEach((c) => c.classList.toggle('is-me', !!n && c.dataset.team === String(n)));
  }

  function setView(v) {
    tabs.forEach((b) => { const on = b.dataset.view === v; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    teamView.hidden = v !== 'team';
    allView.hidden = v !== 'all';
  }

  function choose(n, { view = 'team', scroll = false } = {}) {
    n = Number(n) || 0;
    select.value = n ? String(n) : '';
    renderTeam(n);
    highlight(n);
    setView(view);
    try { n ? localStorage.setItem('nexus-rol-team', n) : localStorage.removeItem('nexus-rol-team'); } catch {}
    if (n) history.replaceState(null, '', `#rol-${pad(n)}`);
    if (scroll) $('#rol').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  select.addEventListener('change', () => choose(select.value));
  tabs.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  document.addEventListener('click', (e) => {
    const c = e.target.closest('.rol-chip, .team-link');
    if (!c) return;
    e.preventDefault();
    choose(c.dataset.team, { scroll: true });
  });

  // Equipo inicial: #rol-05 en la liga, o el último elegido en este navegador
  const fromHash = (location.hash.match(/^#rol-(\d{1,2})$/) || [])[1];
  let saved = null;
  try { saved = localStorage.getItem('nexus-rol-team'); } catch {}
  const start = Number(fromHash || saved) || 0;
  if (start >= 1 && start <= ROL_TEAMS.length) {
    choose(start);
    if (fromHash) setTimeout(() => $('#rol').scrollIntoView({ block: 'start' }), 150);
  }
})();
