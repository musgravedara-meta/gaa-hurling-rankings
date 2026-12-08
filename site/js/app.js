/* Page behaviour: loads data/results.csv and data/counties.json, runs the Elo engine
   (js/elo.js) and draws the rankings table, chart, predictor and results list. */
{
let COUNTIES = {};
const kit = n => { const c = COUNTIES[n]; return c ? [c.jersey, c.band, c.line] : ['#888888', '#dddddd', '#888888']; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jersey = n => { const [a,b] = kit(n); return `<svg class="jer" viewBox="0 0 24 22" aria-hidden="true"><path d="M8 1 4 2.5 0 7l3 3 2-1.6V21h14V8.4l2 1.6 3-3-4-4.5L16 1c-.7 1.6-2.2 2.4-4 2.4S8.7 2.6 8 1Z" fill="${a}" stroke="currentColor" stroke-opacity=".35"/><rect x="5" y="10" width="14" height="3.4" fill="${b}"/></svg>`; };
const fmt = (x, d=0) => x.toFixed(d);
const sgn = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(1);
const pct = x => Math.round(x * 100) + '%';
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dlabel = d => +d.slice(8) + ' ' + MONTHS[+d.slice(5,7)-1];

let base = [], extra = [], R = null, sel = null, season = null;
const $ = id => document.getElementById(id);

function compute() {
  R = HurlingElo.run(base.concat(extra));
  if (!season || !R.matches.some(m => m.season === season)) season = R.season;
  render();
}

/* ---- Header and rankings table ---- */
function render() {
  const top = R.ranked[0], second = R.ranked[1], last = R.matches[R.matches.length-1];
  $('title').textContent = `${top.name} top the hurling Elo rankings`;
  $('sub').textContent = `After ${last.competition} ${last.round.toLowerCase()} on ${dlabel(last.date)} ${last.season}. ${top.name} lead ${second.name} by ${fmt(top.rating-second.rating)} points; ${R.matches.length} games rated since ${R.matches[0].season}.`;
  $('figs').innerHTML = [[fmt(top.rating), top.name + ' rating'], [R.ranked.length, 'counties rated'], [R.matches.length, 'games'], [extra.length ? extra.length + ' added' : last.season, extra.length ? 'trial results' : 'latest season']]
    .map(([b,s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
  $('chgHead').textContent = '± ' + R.season; $('recHead').textContent = R.season + ' W-D-L';
  $('rank').tBodies[0].innerHTML = R.ranked.map(t => {
    const s = t.seasons[R.season], ch = s ? t.rating - s.start : null;
    return `<tr tabindex="0" data-t="${esc(t.name)}" class="${t.name===sel?'sel':''}"><td class="pos">${t.rank}</td><td><span class="cty">${jersey(t.name)}<span>${esc(t.name)}${t.tier===2?'<br><span class="tier">Joe McDonagh</span>':''}</span></span></td><td class="r rt">${fmt(t.rating)}</td><td class="r ${ch==null?'':ch>=0?'up':'down'}">${ch==null?'–':sgn(ch)}</td><td class="r hide-s">${s?`${s.w}-${s.d}-${s.l}`:'–'}</td></tr>`;
  }).join('');
  const opts = R.ranked.map(t => `<option>${esc(t.name)}</option>`).join('');
  for (const [id, def] of [['pa',0],['pb',1],['ah',0],['aa',1]]) { const el = $(id), v = el.value; el.innerHTML = opts; el.value = v || R.ranked[def].name; }
  drawChart(); predict(); results(); method();
}

/* ---- Rating history chart ---- */
const fig = $('fig'), svg = $('chart');
function drawChart() {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W || !R) return;
  const years = [...new Set(R.matches.map(m => m.season))], span = 1.25;
  // Each season runs mid-January (league) to the end of July (All-Ireland final).
  const xv = (d, kind) => { const i = years.indexOf(d.slice(0,4)); if (kind === 'reset') return i*span - 0.12;
    const doy = (Date.UTC(+d.slice(0,4), +d.slice(5,7)-1, +d.slice(8)) - Date.UTC(+d.slice(0,4),0,1)) / 864e5;
    return i*span + Math.max(0, Math.min(1, (doy-14)/(205-14))); };
  const small = W < 520, mL = 44, mR = small ? 78 : 96, mT = 12, mB = 30;
  const all = R.ranked.flatMap(t => t.history.map(h => h.rating));
  const lo = Math.floor((Math.min(...all)-10)/50)*50, hi = Math.ceil((Math.max(...all)+10)/50)*50;
  const X = v => mL + (v + 0.15) / (years.length*span - 0.25 + 0.15) * (W-mL-mR);
  const Y = r => mT + (hi - r) / (hi - lo) * (H-mT-mB);
  const hot = new Set(R.ranked.slice(0,6).map(t => t.name)); if (sel) hot.add(sel);
  let g = '';
  for (let r = lo; r <= hi; r += 50) if (!small || r % 100 === 0) g += `<line x1="${mL}" x2="${W-mR}" y1="${Y(r)}" y2="${Y(r)}" stroke="var(--rule)"/><text x="${mL-8}" y="${Y(r)+4}" text-anchor="end">${r}</text>`;
  years.forEach((y,i) => g += `<text x="${(X(i*span)+X(i*span+1))/2}" y="${H-8}" text-anchor="middle">${small?"’"+y.slice(2):y}</text>`);
  const path = t => t.history.map((h,i) => `${i?'L':'M'}${X(xv(h.date,h.kind)).toFixed(1)},${Y(h.rating).toFixed(1)}`).join('');
  const order = [...R.ranked].sort((a,b) => (hot.has(a.name) - hot.has(b.name)) || ((a.name===sel) - (b.name===sel)));
  for (const t of order) {
    const on = hot.has(t.name), c = kit(t.name)[2], w = t.name === sel ? 4 : on ? 2.5 : 1.2;
    g += `<path d="${path(t)}" fill="none" stroke="${on?c:'var(--mute)'}" stroke-opacity="${on?1:.28}" stroke-width="${w}" stroke-linejoin="round"/>`;
    g += `<path d="${path(t)}" fill="none" stroke="transparent" stroke-width="12" data-t="${esc(t.name)}" style="cursor:pointer"><title>${esc(t.name)}</title></path>`;
  }
  const labs = [...hot].map(n => R.teams.get(n)).sort((a,b) => b.rating - a.rating).map(t => ({t, y: Y(t.rating)}));
  for (let i = 1; i < labs.length; i++) labs[i].y = Math.max(labs[i].y, labs[i-1].y + 16);
  for (const {t,y} of labs) { const x = X(xv(t.history[t.history.length-1].date)); g += `<circle cx="${x}" cy="${Y(t.rating)}" r="3.5" fill="${kit(t.name)[2]}"/><text class="lab" x="${x+8}" y="${y+5}" fill="${kit(t.name)[2]}" style="fill:${kit(t.name)[2]}">${esc(small ? t.name.slice(0,9) : t.name)}</text>`; }
  svg.innerHTML = g;
}
const ro = new ResizeObserver(drawChart); ro.observe(fig);

/* ---- Who would win? ---- */
function predict() {
  const a = $('pa').value, b = $('pb').value, v = $('pv').value;
  if (a === b) { $('prob').innerHTML = ''; $('probNote').textContent = 'Pick two different counties.'; return; }
  const p = HurlingElo.predict(R, a, b, v), la = kit(a)[2], lb = kit(b)[2];
  const txt = c => /^#f|^#6c/.test(c) ? '#111' : '#fff';
  $('prob').innerHTML = `<div style="flex-basis:${p*100}%;background:${la};color:${txt(la)}">${pct(p)}</div><div style="flex-basis:${(1-p)*100}%;background:${lb};color:${txt(lb)};justify-content:flex-end">${pct(1-p)}</div>`;
  const ta = R.teams.get(a), tb = R.teams.get(b);
  $('probNote').textContent = `${a} ${fmt(ta.rating)} v ${b} ${fmt(tb.rating)}${v==='neutral'?'':`, with ${R.config.homeAdv} points added for home ground`}. Draws count as half a win.`;
}

/* ---- Results and rating swings ---- */
function results() {
  const yrs = [...new Set(R.matches.map(m => m.season))].reverse();
  $('seasons').innerHTML = yrs.map(y => `<button type="button" class="${y===season?'':'ghost'}" data-y="${y}" aria-pressed="${y===season}">${y}</button>`).join('');
  let ms = R.matches.map((m,i) => Object.assign({i}, m)).filter(m => m.season === season);
  if (sel) ms = ms.filter(m => m.home === sel || m.away === sel);
  $('h-res').textContent = sel ? `${sel}: ${season} results and rating swings` : 'Results and rating swings';
  $('results').innerHTML = ms.reverse().map(m => {
    const hw = m.homePts > m.awayPts, aw = m.awayPts > m.homePts;
    const winner = hw ? m.home : aw ? m.away : null, pW = hw ? m.expHome : 1 - m.expHome;
    const upset = winner && pW < 0.35;
    const swing = winner ? `${esc(winner)} ${sgn(Math.abs(m.delta))}` : `${esc(m.delta >= 0 ? m.home : m.away)} ${sgn(Math.abs(m.delta))}`;
    const extraTag = m.i >= R.matches.length - extra.length && extra.length ? '<span class="tag" style="color:var(--mute)">trial</span>' : '';
    return `<tr><td style="white-space:nowrap">${dlabel(m.date)}</td><td class="hide-s">${esc(m.competition)}<br><span class="tier">${esc(m.round)}${m.neutral?' · neutral':''}${m.weight!==1?` · weight ×${m.weight}`:''}</span></td>
      <td><span class="${hw?'win':''}">${esc(m.home)}</span> <span class="sc">${esc(m.home_score)}</span> – <span class="sc">${esc(m.away_score)}</span> <span class="${aw?'win':''}">${esc(m.away)}</span>${upset?'<span class="tag">upset</span>':''}${extraTag}${m.notes?`<br><span class="tier">${esc(m.notes)}</span>`:''}</td>
      <td class="r">${swing}</td><td class="r hide-s">${winner ? esc(winner) + ' ' + pct(pW) : 'Draw'}</td></tr>`;
  }).join('') || '<tr><td colspan="5">No games this season.</td></tr>';
}

/* ---- How the ratings work (text built from the live settings) ---- */
function method() {
  const c = R.config;
  $('method').innerHTML = [
    ['Starting point', `Every county starts at ${c.base}, or ${c.tier2Start} if it played Joe McDonagh Cup rather than Leinster or Munster hurling in its first season. Five seasons of results then sort the order out, so no hand-picked starting ranking is needed.`],
    ['Big games count more', `Each game's points are multiplied by its importance: ${c.weights.map(w => `${esc(w.label.toLowerCase())} ×${w.w}`).join(', ')}; everything else ×1. There's no flat bonus for a title: winning a final earns more because the game itself is weighted higher.`],
    ['League and championship', `League round games count less because counties try out players in spring. The league matters because Division 1 and 2A mix the tiers: Waterford meet Offaly and Laois there, not in championship. Counties that only play league hurling${R.skipped.length?` (${esc(R.skipped.join(', '))})`:''} aren't rated.`],
    ['Each game', `Before throw-in each side gets an expected score from the rating gap (400 points ≈ 10-to-1). After the game the winner takes points from the loser in proportion to how surprising the result was. Home sides get ${c.homeAdv} extra points in that sum unless the venue is neutral.`],
    ['Margin of victory', `The margin is the real score difference, so a goal is worth exactly its three points on the scoreboard, with no extra bonus. Bigger wins move ratings more (K = ${c.k} × log of the margin), damped when a favourite wins big so strong teams don't run away. Draws, and games decided on penalties, count as half a win each.`],
    ['Between seasons', `Each winter every rating keeps ${Math.round(c.seasonCarry*100)}% of its distance from the average of the tier it will play in that year (Liam MacCarthy or Joe McDonagh), because panels and managers change. A promoted county is pulled up toward the top tier and a relegated one down. That's the step you see at the start of each year on the chart.`],
  ].map(([h,p]) => `<div><h3>${h}</h3><p>${p}</p></div>`).join('');
}

/* ---- Events ---- */
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function select(name) { sel = sel === name ? null : name; render(); }

$('rank').addEventListener('click', e => { const tr = e.target.closest('tr[data-t]'); if (tr) select(tr.dataset.t); });
$('rank').addEventListener('keydown', e => { const tr = e.target.closest('tr[data-t]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(tr.dataset.t); } });
svg.addEventListener('click', e => { const p = e.target.closest('[data-t]'); if (p) select(p.dataset.t); });
for (const id of ['pa','pb','pv']) $(id).addEventListener('change', predict);
$('seasons').addEventListener('click', e => { const b = e.target.closest('[data-y]'); if (b) { season = b.dataset.y; results(); } });
$('add').addEventListener('submit', e => {
  e.preventDefault();
  const r = { date: today(), competition: $('ac').value, round: 'Trial', home: $('ah').value, away: $('aa').value, home_score: $('ahs').value.trim(), away_score: $('aas').value.trim(), venue: '', neutral: $('an').value, notes: '' };
  if (r.home === r.away) return;
  extra.push(r); season = r.date.slice(0,4);
  $('csvRow').textContent = extra.map(x => [x.date,x.competition,'Round ?',x.home,x.away,x.home_score,x.away_score,'Venue',x.neutral,''].join(',')).join('\n');
  $('csvOut').hidden = false; compute();
});
$('undo').addEventListener('click', () => { extra = []; $('csvOut').hidden = true; compute(); });
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('csvRow').textContent); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Select the text to copy'; } });

/* ---- Load data ---- */
const get = (url, as) => fetch(url).then(r => { if (!r.ok) throw new Error(url + ': HTTP ' + r.status); return r[as](); });
Promise.all([get('data/results.csv', 'text'), get('data/counties.json', 'json')])
  .then(([csv, counties]) => { COUNTIES = counties; base = HurlingElo.parseCSV(csv); compute(); })
  .catch(err => { $('err').style.display = 'block'; $('err').textContent = 'Could not load the data (' + err.message + '). If you opened the file directly, run tools/serve.ps1 and open http://localhost:8765 instead.'; });
}
