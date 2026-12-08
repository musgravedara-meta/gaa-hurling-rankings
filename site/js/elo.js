/* Hurling Elo engine. No dependencies; works in the browser (window.HurlingElo) and in Node (module.exports). */
(function (root) {
  'use strict';

  const DEFAULTS = {
    base: 1500,            // starting rating for Liam MacCarthy (tier 1) counties
    tier2Start: 1350,      // starting rating for counties first seen in a tier-2 competition
    tier1Comps: ['Munster SHC', 'Leinster SHC'],   // playing in these in a season makes a county tier 1 that year
    tier2Comps: ['Joe McDonagh Cup'],
    k: 24,                 // base K-factor before the margin multiplier
    homeAdv: 60,           // Elo points added to the home side when the venue is not neutral
    seasonCarry: 0.8,      // share of a team's distance from its tier's mean kept over the winter
    // Game importance: K is multiplied by the weight of the FIRST rule whose competition
    // and round patterns (case-insensitive regular expressions) both match. No match = 1.
    weights: [
      { label: 'All-Ireland final',          comp: 'All-Ireland SHC', round: '^final',              w: 1.5 },
      { label: 'All-Ireland preliminary QF', comp: 'All-Ireland SHC', round: 'prelim',              w: 1.1 },
      { label: 'All-Ireland QF and SF',      comp: 'All-Ireland SHC', round: '',                    w: 1.2 },
      { label: 'Provincial or Joe McDonagh final', comp: 'Munster|Leinster|Joe McDonagh', round: '^final', w: 1.2 },
      { label: 'League finals and play-offs', comp: '^NHL',           round: 'final|semi|play-off', w: 1.0 },
      { label: 'League round game',          comp: '^NHL',            round: '',                    w: 0.8 },
    ],
  };

  function weightOf(cfg, r) {
    for (const rule of cfg.weights) {
      if (new RegExp(rule.comp, 'i').test(r.competition) && new RegExp(rule.round, 'i').test(r.round || '')) return rule.w;
    }
    return 1;
  }

  function parseCSV(text) {
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); cell = '';
        if (row.some(v => v.trim() !== '')) rows.push(row);
        row = [];
      } else cell += c;
    }
    row.push(cell);
    if (row.some(v => v.trim() !== '')) rows.push(row);
    const head = rows.shift().map(h => h.trim());
    return rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
  }

  // "2-24" -> 30 (a goal is worth three points)
  function points(score) {
    const m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(String(score).trim());
    if (!m) throw new Error('Bad score "' + score + '" (expected goals-points, e.g. 2-24)');
    return +m[1] * 3 + +m[2];
  }

  function expected(diff) { return 1 / (1 + Math.pow(10, -diff / 400)); }

  // FiveThirtyEight-style margin multiplier: bigger wins move ratings more,
  // damped when the favourite wins so ratings don't run away.
  function marginMult(margin, winnerDiff) {
    if (margin === 0) return 1;
    return Math.log(margin + 1) * (2.2 / (winnerDiff * 0.001 + 2.2));
  }

  function run(rows, opts) {
    const cfg = Object.assign({}, DEFAULTS, opts || {});
    const teams = new Map();
    const matches = [];
    const valid = rows.filter(r => r.date && r.home && r.away && r.home_score && r.away_score);
    // Tier of each county in each season comes from the championship it plays that year.
    const champ = new Set(), tier1 = new Set(), champYears = new Set();
    for (const r of valid) {
      const yr = r.date.slice(0, 4);
      if (cfg.tier1Comps.includes(r.competition)) { tier1.add(r.home + '|' + yr); tier1.add(r.away + '|' + yr); champYears.add(yr); }
      if (cfg.tier1Comps.includes(r.competition) || cfg.tier2Comps.includes(r.competition) || /All-Ireland SHC/.test(r.competition)) { champ.add(r.home); champ.add(r.away); }
    }
    // Before a season's championship is in the data, use the latest earlier season's tiers.
    const tierIn = (name, yr) => {
      let y = +yr;
      while (!champYears.has(String(y)) && y > 1900 && [...champYears].some(c => +c < y)) y--;
      return tier1.has(name + '|' + y) ? 1 : 2;
    };
    // League-only counties (never in Liam MacCarthy or Joe McDonagh) are left out.
    const skipped = new Set();
    const list = valid.map((r, i) => Object.assign({ _i: i }, r))
      .filter(r => { const ok = champ.has(r.home) && champ.has(r.away); if (!ok) [r.home, r.away].forEach(n => champ.has(n) || skipped.add(n)); return ok; })
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a._i - b._i);
    let season = null;

    const team = (name, comp, date) => {
      if (!teams.has(name)) {
        const start = tierIn(name, date.slice(0, 4)) === 2 ? cfg.tier2Start : cfg.base;
        teams.set(name, { name, rating: start, start, history: [{ date, rating: start, kind: 'start' }], seasons: {} });
      }
      return teams.get(name);
    };

    for (const r of list) {
      const yr = r.date.slice(0, 4);
      if (season !== null && yr !== season) {
        // Regress toward the mean of the team's own tier last season, so the closed
        // Joe McDonagh pool doesn't gain rating points every winter.
        const all = [...teams.values()];
        // A county that plays tier-1 championship in the coming season is pulled toward the
        // tier-1 average, so promotion lifts a county and relegation lowers it.
        const tierOf = t => tierIn(t.name, yr);
        const means = {};
        for (const tier of [1, 2]) {
          const g = all.filter(t => tierOf(t) === tier);
          means[tier] = g.length ? g.reduce((s, t) => s + t.rating, 0) / g.length : cfg.base;
        }
        for (const t of all) {
          const mean = means[tierOf(t)];
          t.rating = mean + cfg.seasonCarry * (t.rating - mean);
          t.history.push({ date: yr + '-01-01', rating: t.rating, kind: 'reset' });
        }
      }
      season = yr;

      const h = team(r.home, r.competition, r.date), a = team(r.away, r.competition, r.date);
      const hs = points(r.home_score), as = points(r.away_score);
      const neutral = /^(true|yes|1|y)$/i.test(r.neutral);
      const diff = h.rating - a.rating + (neutral ? 0 : cfg.homeAdv);
      const eH = expected(diff);
      const sH = hs > as ? 1 : hs < as ? 0 : 0.5;
      const winnerDiff = hs >= as ? diff : -diff;
      const w = weightOf(cfg, r);
      const mult = marginMult(Math.abs(hs - as), winnerDiff);
      const delta = cfg.k * w * mult * (sH - eH);
      const pre = [h.rating, a.rating];
      h.rating += delta; a.rating -= delta;

      for (const [t, opp, res, d] of [[h, a, sH, delta], [a, h, 1 - sH, -delta]]) {
        const s = t.seasons[yr] || (t.seasons[yr] = { w: 0, d: 0, l: 0, t2: 0, start: t.history[t.history.length - 1].rating });
        res === 1 ? s.w++ : res === 0 ? s.l++ : s.d++;
        if (cfg.tier2Comps.includes(r.competition)) s.t2++;
        t.history.push({ date: r.date, rating: t.rating, delta: d, opp: opp.name, kind: 'match', m: matches.length });
      }
      matches.push(Object.assign({}, r, {
        season: yr, neutral, homePts: hs, awayPts: as,
        preHome: pre[0], preAway: pre[1], expHome: eH, delta, weight: w, mult, diff,
      }));
    }

    const ranked = [...teams.values()].sort((x, y) => y.rating - x.rating);
    ranked.forEach((t, i) => { t.rank = i + 1; });
    ranked.forEach(t => { t.tier = tierIn(t.name, season); });
    return { config: cfg, teams, ranked, matches, season, skipped: [...skipped].sort() };
  }

  // Chance that A beats B (draws count half). venue: 'neutral' | 'a' | 'b'
  function predict(result, a, b, venue) {
    const ta = result.teams.get(a), tb = result.teams.get(b);
    if (!ta || !tb) return null;
    const adv = venue === 'a' ? result.config.homeAdv : venue === 'b' ? -result.config.homeAdv : 0;
    return expected(ta.rating - tb.rating + adv);
  }

  const api = { DEFAULTS, weightOf, parseCSV, points, expected, marginMult, run, predict };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HurlingElo = api;
})(typeof window !== 'undefined' ? window : globalThis);
