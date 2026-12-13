// Chart maths. Needs the astronomy-engine global `Astronomy` (browser) or require (Node).
(function (root) {
  const A = root.Astronomy || (typeof require !== 'undefined' ? require('astronomy-engine') : null);
  const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const BODIES = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
  const norm = d => ((d % 360) + 360) % 360;
  // Prose leaves this file as messages {k, p}; the page renders them in the chosen language (see i18n.js).
  const M = (k, p) => ({ k, p });
  const R = Math.PI / 180;

  // Minutes east of UTC that `zone` uses at instant `ms`.
  function zoneOffset(zone, ms) {
    const p = {};
    for (const x of new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(ms))) p[x.type] = +x.value;
    return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000;
  }

  // Local wall-clock birth time in `zone` -> UTC Date. Two passes settle DST edges.
  function localToUtc(y, mo, d, h, mi, zone) {
    const wall = Date.UTC(y, mo - 1, d, h, mi);
    let ms = wall - zoneOffset(zone, wall) * 60000;
    ms = wall - zoneOffset(zone, ms) * 60000;
    return new Date(ms);
  }

  // Lahiri ayanamsa, linear: 23.853° at J2000, 50.2888"/year. shortcut: ~0.01° off over a century, fine for signs.
  const ayanamsa = date => 23.853 + ((date - Date.UTC(2000, 0, 1, 12)) / 31557600000) * 50.2888 / 3600;

  function lon(body, date) {
    if (body === 'Sun') return A.SunPosition(date).elon;
    if (body === 'Moon') return A.EclipticGeoMoon(date).lon;
    return A.Ecliptic(A.GeoVector(body, date, true)).elon;
  }

  // Ascendant and Midheaven from sidereal time, true obliquity and latitude.
  function angles(date, lat, lng) {
    const eps = A.e_tilt(A.MakeTime(date)).tobl * R;
    const ramc = norm(A.SiderealTime(date) * 15 + lng) * R;
    const asc = norm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat * R) * Math.sin(eps))) / R);
    const mc = norm(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) / R);
    return { asc, mc };
  }

  // Mean lunar node (Meeus 47.7).
  function node(date) {
    const T = (date - Date.UTC(2000, 0, 1, 12)) / 3155760000000;
    return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T);
  }

  const place = l => ({ lon: l, sign: Math.floor(norm(l) / 30), deg: norm(l) % 30 });

  // sidereal: subtract Lahiri ayanamsa. Houses are whole-sign from the Ascendant (works at any latitude).
  function chart(date, lat, lng, sidereal) {
    const off = sidereal ? ayanamsa(date) : 0;
    const later = new Date(+date + 6 * 3600000);
    const planets = BODIES.map(b => {
      const l = norm(lon(b, date) - off);
      const p = place(l);
      p.name = b;
      p.retro = b !== 'Sun' && b !== 'Moon' && norm(lon(b, later) - lon(b, date) + 180) - 180 < 0;
      return p;
    });
    const n = place(norm(node(date) - off)); n.name = 'North Node'; n.retro = true;
    planets.push(n);
    const a = angles(date, lat, lng);
    const asc = place(norm(a.asc - off)), mc = place(norm(a.mc - off));
    // Nakshatras are always sidereal, whichever zodiac the chart shows.
    const toSid = sidereal ? 0 : ayanamsa(date);
    for (const p of planets.concat(asc)) { p.house = ((p.sign - asc.sign + 12) % 12) + 1; p.nak = nakshatra(p.lon - toSid); }
    return { planets, asc, mc, sidereal: !!sidereal };
  }

  const ASPECTS = [['conjunct', 0, 8], ['sextile', 60, 4], ['square', 90, 6], ['trine', 120, 6], ['opposite', 180, 8]];
  // Aspects between two sets of points, tightest first.
  function aspects(a, b, orbScale = 1) {
    const out = [];
    for (const p of a) for (const q of b) {
      if (p === q) continue;
      const d = Math.abs(norm(p.lon - q.lon + 180) - 180);
      for (const [type, ang, orb] of ASPECTS) {
        const o = Math.abs(d - ang);
        if (o <= orb * orbScale) out.push({ p, q, type, orb: o });
      }
    }
    return out.sort((x, y) => x.orb - y.orb);
  }

  const NAKS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
  const DASA = [['Ketu',7],['Venus',20],['Sun',6],['Moon',10],['Mars',7],['Rahu',18],['Jupiter',16],['Saturn',19],['Mercury',17]];
  const NAK = 360 / 27, YEAR = 365.25 * 86400000;

  // Nakshatra of a sidereal longitude: index, pada 1-4, ruling planet, fraction already passed.
  function nakshatra(sid) {
    const x = norm(sid) / NAK, i = Math.floor(x);
    return { i, name: NAKS[i], pada: Math.floor((x - i) * 4) + 1, lord: DASA[i % 9][0], done: x - i };
  }

  // Vimshottari dasha from the sidereal Moon: 9 mahadashas from birth, each with its 9 antardashas.
  // The first period starts before birth, by the part of the Moon's nakshatra already passed.
  function dashas(birth, moonSid) {
    const n = nakshatra(moonSid), k = n.i % 9;
    let t = +birth - n.done * DASA[k][1] * YEAR;
    const out = [];
    for (let j = 0; j < 9; j++) {
      const [lord, yrs] = DASA[(k + j) % 9], start = t, subs = [];
      let s = t;
      for (let m = 0; m < 9; m++) {
        const [sl, sy] = DASA[(k + j + m) % 9], len = yrs * sy / 120 * YEAR;
        subs.push({ lord: sl, start: new Date(s), end: new Date(s + len) });
        s += len;
      }
      t += yrs * YEAR;
      out.push({ lord, years: yrs, start: new Date(start), end: new Date(t), subs });
    }
    return out;
  }

  // Navamsa (D9) sign of a sidereal longitude: each sign split in nine 3°20' parts, counted on from Aries.
  // Same as the rule: fire signs start at Aries, earth at Capricorn, air at Libra, water at Cancer.
  const navamsa = sid => Math.floor(norm(sid) * 9 / 30 + 1e-9) % 12;

  // Manglik dosha: Mars in house 1, 2, 4, 7, 8 or 12 counted (whole-sign) from Lagna, Moon and Venus.
  // Signs are sidereal indexes 0-11; refs maps a reference name to its sign (Lagna left out if time unknown).
  // Cancellations are only the two most widely cited: Mars in own or exalted sign, and Mars joined or aspected by Jupiter.
  const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12];
  function manglik(mars, jup, refs) {
    const checks = Object.entries(refs).map(([from, sign]) => {
      const house = ((mars - sign + 12) % 12) + 1;
      return { from, house, hit: MANGLIK_HOUSES.includes(house) };
    });
    const fromJup = ((mars - jup + 12) % 12) + 1;
    const cancels = [];
    if (EXALT.Mars === mars) cancels.push(M('mc.exalt', { sign: SIGNS[mars] }));
    else if (LORD[mars] === 'Mars') cancels.push(M('mc.own', { sign: SIGNS[mars] }));
    if (fromJup === 1) cancels.push(M('mc.jupWith'));
    else if ([5, 7, 9].includes(fromJup)) cancels.push(M('mc.jupAsp', { h: fromJup }));
    const lagnaHit = checks.some(c => c.from === 'Lagna' && c.hit), anyHit = checks.some(c => c.hit);
    const level = !anyHit ? 'none' : cancels.length ? 'cancelled' : lagnaHit ? 'full' : 'mild';
    return { checks, cancels, level };
  }

  // Ashtakoota Guna Milan (36 points) from the two sidereal Moon longitudes. Tables follow common North Indian practice;
  // where texts differ (Vashya, Gana, Yoni grades) this uses the widely published version, with rows = groom.
  const VARNA = ['Kshatriya','Vaishya','Shudra','Brahmin'];          // by sign % 4: fire, earth, air, water
  const VASHYA = ['Chatushpada','Manava','Jalachara','Vanachara','Keeta'];
  const VASHYA_T = [[2,1,1,.5,1],[1,2,.5,0,1],[1,.5,2,1,1],[.5,0,1,2,0],[1,1,1,0,2]];
  const YONI = ['Horse','Elephant','Sheep','Serpent','Dog','Cat','Rat','Cow','Buffalo','Tiger','Deer','Monkey','Mongoose','Lion'];
  const NAK_YONI = [0,1,2,3,3,4,5,2,5,6,6,7,8,9,8,9,10,10,4,11,12,11,13,0,13,7,1];
  const YONI_T = [
    [4,2,2,3,2,2,2,1,0,1,3,3,2,1],[2,4,3,3,2,2,2,2,3,1,2,3,2,0],[2,3,4,2,1,2,1,3,3,1,2,0,3,1],[3,3,2,4,2,1,1,1,1,2,2,2,0,2],
    [2,2,1,2,4,2,1,2,2,1,0,2,1,1],[2,2,2,1,2,4,0,2,2,1,3,3,2,1],[2,2,1,1,1,0,4,2,2,2,2,2,1,2],[1,2,3,1,2,2,2,4,3,0,3,2,2,1],
    [0,3,3,1,2,2,2,3,4,1,2,2,2,1],[1,1,1,2,1,1,2,0,1,4,1,1,2,1],[3,2,2,2,0,3,2,3,2,1,4,2,2,1],[3,3,0,2,2,3,2,2,2,1,2,4,3,2],
    [2,2,3,0,1,2,1,2,2,2,2,3,4,2],[1,0,1,2,1,1,2,1,1,1,1,2,2,4]];
  // Exaltation signs (debilitation is the opposite sign).
  const EXALT = {Sun:0, Moon:1, Mars:9, Mercury:5, Jupiter:3, Venus:11, Saturn:6};
  const dignity = (name, sign) => EXALT[name] === sign ? 'exalted' : (EXALT[name] + 6) % 12 === sign ? 'debilitated' : LORD[sign] === name ? 'own' : null;
  const LORD = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
  // Natural friendship: [friends, enemies]; everyone else is neutral.
  const REL = {Sun:[['Moon','Mars','Jupiter'],['Venus','Saturn']],Moon:[['Sun','Mercury'],[]],Mars:[['Sun','Moon','Jupiter'],['Mercury']],
    Mercury:[['Sun','Venus'],['Moon']],Jupiter:[['Sun','Moon','Mars'],['Mercury','Venus']],Venus:[['Mercury','Saturn'],['Sun','Moon']],
    Saturn:[['Mercury','Venus'],['Sun','Moon','Mars']]};
  const rel = (a, b) => REL[a][0].includes(b) ? 'f' : REL[a][1].includes(b) ? 'e' : 'n';
  const MAITRI = {ff:5, fn:4, nf:4, nn:3, fe:1, ef:1, ne:.5, en:.5, ee:0};
  const GANA = ['Deva','Manushya','Rakshasa'];
  const NAK_GANA = [0,1,2,1,0,1,0,0,2,2,1,1,0,2,0,2,0,2,2,1,1,0,2,2,1,1,0];
  const GANA_T = [[6,6,1],[5,6,0],[1,0,6]];
  const NADI = ['Adi','Madhya','Antya'];
  const nadiOf = i => [0,1,2,2,1,0][i % 6];
  const vashyaOf = sid => { const s = Math.floor(norm(sid) / 30), d = norm(sid) % 30;
    return s === 8 ? (d < 15 ? 1 : 0) : s === 9 ? (d < 15 ? 0 : 2) : [0,0,1,2,3,1,1,4,0,0,1,2][s]; };

  function gunaMilan(brideSid, groomSid) {
    const b = { sign: Math.floor(norm(brideSid) / 30), nak: nakshatra(brideSid).i }, g = { sign: Math.floor(norm(groomSid) / 30), nak: nakshatra(groomSid).i };
    const vr = s => [3, 2, 1, 4][s % 4]; // Brahmin 4 > Kshatriya 3 > Vaishya 2 > Shudra 1
    const tara = (from, to) => [3, 5, 7].includes((((to - from + 27) % 27) + 1) % 9);
    const tb = tara(b.nak, g.nak), tg = tara(g.nak, b.nak);
    const lb = LORD[b.sign], lg = LORD[g.sign];
    const dist = ((g.sign - b.sign + 12) % 12) + 1;
    const vb = vashyaOf(brideSid), vg = vashyaOf(groomSid);
    const rows = [
      ['Varna', 1, vr(g.sign) >= vr(b.sign) ? 1 : 0, VARNA[b.sign % 4], VARNA[g.sign % 4]],
      ['Vashya', 2, VASHYA_T[vg][vb], VASHYA[vb], VASHYA[vg]],
      ['Tara', 3, (tb ? 0 : 1.5) + (tg ? 0 : 1.5), tb ? 'unfavourable' : 'favourable', tg ? 'unfavourable' : 'favourable'],
      ['Yoni', 4, YONI_T[NAK_YONI[g.nak]][NAK_YONI[b.nak]], YONI[NAK_YONI[b.nak]], YONI[NAK_YONI[g.nak]]],
      ['Graha Maitri', 5, lb === lg ? 5 : MAITRI[rel(lg, lb) + rel(lb, lg)], lb, lg],
      ['Gana', 6, GANA_T[NAK_GANA[g.nak]][NAK_GANA[b.nak]], GANA[NAK_GANA[b.nak]], GANA[NAK_GANA[g.nak]]],
      ['Bhakoot', 7, [2, 12, 5, 9, 6, 8].includes(dist) ? 0 : 7, SIGNS[b.sign], SIGNS[g.sign]],
      ['Nadi', 8, nadiOf(b.nak) === nadiOf(g.nak) ? 0 : 8, NADI[nadiOf(b.nak)], NADI[nadiOf(g.nak)]],
    ].map(([name, max, score, bride, groom]) => ({ name, max, score, bride, groom }));
    return { rows, total: rows.reduce((a, r) => a + r.score, 0), signDistance: dist, b, g };
  }

  // Sade Sati: sidereal Saturn in the 12th, 1st or 2nd sign from the natal Moon sign (rising, peak, setting).
  // Scans Saturn's sign every 3 days and bisects each change to the hour. A retrograde dip out of the
  // three signs shorter than 18 months stays inside one period, as almanacs count it.
  const satSign = t => Math.floor(norm(lon('Saturn', new Date(t)) - ayanamsa(new Date(t))) / 30);
  // Sade Sati and Dhaiya ask for the same span on each submit; the segments don't depend on the person, so keep the last scan.
  let satCache = null;
  function saturnSegments(from, to) {
    const key = +from + '|' + +to;
    if (satCache?.key !== key) satCache = { key, segs: scanSaturn(from, to) };
    return satCache.segs;
  }
  function scanSaturn(from, to) {
    const step = 3 * 864e5, segs = [];
    let r = satSign(+from), s0 = +from;
    for (let t = +from + step; t < +to + step; t += step) {
      const tt = Math.min(t, +to), r2 = satSign(tt);
      if (r2 !== r) {
        let a = tt - step, b = tt;
        while (b - a > 36e5) { const m = (a + b) / 2; if (satSign(m) === r) a = m; else b = m; }
        segs.push({ sign: r, start: s0, end: b }); s0 = b; r = r2;
      }
    }
    segs.push({ sign: r, start: s0, end: +to });
    return segs;
  }
  const PHASE = { 11: 'rising', 0: 'peak', 1: 'setting' };
  // Dhaiya (small Panoti): Saturn 4th (Kantaka) or 8th (Ashtama) from the Moon sign, about 2.5 years each.
  const DHAIYA = { 3: '4th', 7: '8th' };
  const sadeSati = (moonSign, from, to) => saturnPeriods(moonSign, from, to, PHASE);
  const dhaiya = (moonSign, from, to) => saturnPeriods(moonSign, from, to, DHAIYA);
  // Periods while Saturn sits in the signs named in phases (keyed by distance from the Moon sign, 0 = same sign).
  function saturnPeriods(moonSign, from, to, phases) {
    const periods = [];
    for (const g of saturnSegments(from, to)) {
      const ph = phases[(g.sign - moonSign + 12) % 12];
      if (!ph) continue;
      const last = periods[periods.length - 1], seg = { phase: ph, start: new Date(g.start), end: new Date(g.end) };
      if (last && g.start - last.end < 548 * 864e5) { last.phases.push(seg); last.end = seg.end; }
      else periods.push({ start: seg.start, end: seg.end, phases: [seg] });
    }
    return periods;
  }

  // Kaal Sarp: Sun to Saturn all on one side of the Rahu-Ketu axis (by degree). One planet outside = partial.
  // The 12 types are named by Rahu's whole-sign house from the Lagna.
  const KAAL_SARP = ['Anant','Kulik','Vasuki','Shankhpal','Padma','Mahapadma','Takshak','Karkotak','Shankhachood','Ghatak','Vishdhar','Sheshnag'];
  function kaalSarp(planets, rahu, lagnaSign) {
    const fwd = planets.filter(p => { const d = norm(p.lon - rahu); return d > 0 && d < 180; }); // from Rahu on towards Ketu
    const back = planets.filter(p => !fwd.includes(p));
    const [side, out] = fwd.length >= back.length ? ['rahu-ketu', back] : ['ketu-rahu', fwd];
    const level = out.length === 0 ? 'full' : out.length === 1 ? 'partial' : 'none';
    const rahuHouse = lagnaSign == null ? null : ((Math.floor(norm(rahu) / 30) - lagnaSign + 12) % 12) + 1;
    return { level, side, outside: out.map(p => p.name), rahuHouse, type: rahuHouse && level !== 'none' ? KAAL_SARP[rahuHouse - 1] : null };
  }

  // Pitra dosha: the commonly listed indicators, by sidereal sign (whole-sign houses). signs maps planet name -> sign 0-11,
  // Rahu and Ketu included; lagnaSign is null when the birth time is unknown, which drops the house-based checks.
  function pitraDosha(signs, lagnaSign) {
    const found = [], with_ = (a, b) => signs[a] === signs[b];
    if (with_('Sun', 'Rahu')) found.push(M('pd.sunRahu'));
    if (with_('Sun', 'Ketu')) found.push(M('pd.sunKetu'));
    if (with_('Sun', 'Saturn')) found.push(M('pd.sunSaturn'));
    if (lagnaSign != null) {
      const ninth = (lagnaSign + 8) % 12, lord = LORD[ninth];
      if (signs.Rahu === ninth) found.push(M('pd.rahu9'));
      if (signs.Ketu === ninth) found.push(M('pd.ketu9'));
      if (signs[lord] === signs.Rahu) found.push(M('pd.lordRahu', { lord }));
      if (signs[lord] === signs.Ketu) found.push(M('pd.lordKetu', { lord }));
    }
    return { found, level: found.length === 0 ? 'none' : found.length === 1 ? 'mild' : 'strong' };
  }

  // ---- Yoga and dosha checks: one registry, one context per chart ----
  const SEVEN = ['Sun','Moon','Mars','Mercury','Jupiter','Venus','Saturn'], FIVE = ['Mars','Mercury','Jupiter','Venus','Saturn'];
  const KENDRA = [1, 4, 7, 10];
  // Sidereal context: sign and lon for the seven grahas plus Rahu and Ketu; lagna is null when the birth time is unknown.
  function yogaContext(c, utc, notime) {
    const off = c.sidereal ? 0 : ayanamsa(utc), lon = {}, sign = {}, retro = {};
    c.planets.slice(0, 7).forEach(p => { lon[p.name] = norm(p.lon - off); retro[p.name] = !!p.retro; });
    lon.Rahu = norm(c.planets[10].lon - off); lon.Ketu = norm(lon.Rahu + 180);
    for (const k in lon) sign[k] = Math.floor(lon[k] / 30);
    const lagnaLon = notime ? null : norm(c.asc.lon - off);
    return { lon, sign, retro, lagnaLon, lagna: notime ? null : Math.floor(lagnaLon / 30), moonNak: nakshatra(lon.Moon) };
  }
  const hFrom = (x, from) => ((x - from + 12) % 12) + 1; // whole-sign house of sign x counted from sign from
  const lordOf = (ctx, house) => LORD[(ctx.lagna + house - 1) % 12];
  const together = (ctx, a, bs) => bs.filter(b => ctx.sign[a] === ctx.sign[b]);
  const J = (join, items) => ({ join, items }); // joined as-is in every language
  const RU = name => M('rule.' + name);
  const conj = (name, kind, a, bs) => ({ name, kind, group: 'conjunction', rule: RU(name), test: ctx => {
    const w = together(ctx, a, bs); return { on: w.length > 0, why: w.length ? M('w.conj', { a, list: w, sign: SIGNS[ctx.sign[a]] }) : '' }; } });
  const COMBUST = {Moon:[12,12], Mars:[17,17], Mercury:[14,12], Jupiter:[11,11], Venus:[10,8], Saturn:[15,15]}; // [direct, retrograde]
  const MAHAPURUSHA = {Mars:'Ruchaka', Mercury:'Bhadra', Jupiter:'Hamsa', Venus:'Malavya', Saturn:'Sasa'};
  const GANDMOOL = [0, 8, 9, 17, 18, 26]; // Ashwini, Ashlesha, Magha, Jyeshtha, Mula, Revati
  const sep = (a, b) => { const d = norm(a - b); return d > 180 ? 360 - d : d; };
  // Debilitated planets with their Neecha Bhanga reason ('' when none applies).
  function debilitated(ctx) {
    return SEVEN.filter(p => dignity(p, ctx.sign[p]) === 'debilitated').map(p => {
      const refs = [['ref.moon', ctx.sign.Moon]].concat(ctx.lagna == null ? [] : [['ref.lagna', ctx.lagna]]);
      const lords = [[LORD[ctx.sign[p]], 'nb.role.deb'], [LORD[EXALT[p]], 'nb.role.ex']];
      // The Moon as a lord never counts from itself: it is always 1st from itself.
      for (const [l, role] of lords) for (const [rn, rs] of refs)
        if (!(l === 'Moon' && rn === 'ref.moon') && KENDRA.includes(hFrom(ctx.sign[l], rs))) return { p, nb: M('nb', { lord: l, role: M(role), ref: M(rn) }) };
      return { p, nb: '' };
    });
  }
  // Lagna hemmed in: planets of the given set in both the 12th and the 2nd house.
  const kartari = (name, kind, set) => ({ name, kind, group: 'lagna', needsTime: true, rule: RU(name), test: ctx => {
    const at = h => set.filter(p => hFrom(ctx.sign[p], ctx.lagna) === h), a = at(12), b = at(2);
    return { on: a.length > 0 && b.length > 0, why: M('w.kart', { a, b }) }; } });
  const YOGAS = [
    // Same-sign conjunctions: no birth time needed.
    conj('Guru Chandal dosha', 'dosha', 'Jupiter', ['Rahu', 'Ketu']),
    { name: 'Grahan dosha', kind: 'dosha', group: 'conjunction', rule: RU('Grahan dosha'), test: ctx => {
      const w = ['Sun', 'Moon'].flatMap(a => together(ctx, a, ['Rahu', 'Ketu']).map(b => M('w.with', { a, b, sign: SIGNS[ctx.sign[a]] })));
      return { on: w.length > 0, why: w.length ? M('w.end', { x: w }) : '' }; } },
    conj('Shrapit dosha', 'dosha', 'Saturn', ['Rahu']),
    conj('Angarak dosha', 'dosha', 'Mars', ['Rahu', 'Ketu']),
    conj('Vish dosha', 'dosha', 'Moon', ['Saturn']),
    conj('Budhaditya yoga', 'yoga', 'Sun', ['Mercury']),
    conj('Chandra-Mangal yoga', 'yoga', 'Moon', ['Mars']),
    // Moon-based.
    { name: 'Gandmool dosha', kind: 'dosha', group: 'moon', rule: RU('Gandmool dosha'), test: ctx =>
      ({ on: GANDMOOL.includes(ctx.moonNak.i), why: M('w.gand', { nak: ctx.moonNak.name }) }) },
    { name: 'Kemadruma dosha', kind: 'dosha', group: 'moon', rule: RU('Kemadruma dosha'), test: ctx => {
      const m = ctx.sign.Moon, near = FIVE.filter(p => [2, 12].includes(hFrom(ctx.sign[p], m)));
      if (near.length) return { on: false };
      const fromMoon = FIVE.filter(p => KENDRA.includes(hFrom(ctx.sign[p], m)));
      const fromLagna = ctx.lagna == null ? [] : FIVE.filter(p => KENDRA.includes(hFrom(ctx.sign[p], ctx.lagna)));
      const moonK = ctx.lagna != null && KENDRA.includes(hFrom(m, ctx.lagna));
      const cancel = fromMoon.length ? M('c.kema.moon', { list: fromMoon }) : fromLagna.length ? M('c.kema.lagna', { list: fromLagna }) : moonK ? M('c.kema.moonK') : '';
      return { on: true, why: M('w.kema', { sign: SIGNS[m] }), cancel };
    } },
    ...[['Sunapha yoga', [2]], ['Anapha yoga', [12]], ['Durudhura yoga', [2, 12]]].map(([name, sides]) => ({
      name, kind: 'yoga', group: 'moon', rule: RU(name), test: ctx => {
        const at = h => FIVE.filter(p => hFrom(ctx.sign[p], ctx.sign.Moon) === h), two = at(2), twelve = at(12);
        const on = sides.length === 2 ? two.length > 0 && twelve.length > 0 : sides[0] === 2 ? two.length > 0 && !twelve.length : twelve.length > 0 && !two.length;
        return { on, why: M('w.end', { x: J('; ', [two.length && M('w.su2', { list: two }), twelve.length && M('w.su12', { list: twelve })].filter(Boolean)) }) };
      } })),
    { name: 'Gaja Kesari yoga', kind: 'yoga', group: 'moon', rule: RU('Gaja Kesari yoga'), test: ctx => {
      const h = hFrom(ctx.sign.Jupiter, ctx.sign.Moon); return { on: KENDRA.includes(h), why: M(h === 1 ? 'w.gaja1' : 'w.gaja', { sign: SIGNS[ctx.sign.Jupiter], h }) }; } },
    { name: 'Amavasya dosha', kind: 'dosha', group: 'moon', rule: RU('Amavasya dosha'), test: ctx => {
      const e = norm(ctx.lon.Moon - ctx.lon.Sun); return { on: e >= 348, why: M('w.amav', { d: (360 - e).toFixed(1) }) }; } },
    // Planet strength.
    { name: 'Exalted planets', kind: 'yoga', group: 'strength', rule: RU('Exalted planets'), test: ctx => {
      const w = SEVEN.filter(p => dignity(p, ctx.sign[p]) === 'exalted'); return { on: w.length > 0, why: M('w.end', { x: J(', ', w.map(p => M('w.inSign', { p, sign: SIGNS[ctx.sign[p]] }))) }) }; } },
    { name: 'Neecha Bhanga Raja yoga', kind: 'yoga', group: 'strength', rule: M('rule.nb'), test: ctx => {
      const w = debilitated(ctx).filter(d => d.nb); return { on: w.length > 0, why: J(' ', w.map(d => M('w.nb', { p: d.p, sign: SIGNS[ctx.sign[d.p]], nb: d.nb }))) }; } },
    { name: 'Debilitated planets', kind: 'dosha', group: 'strength', rule: RU('Debilitated planets'), test: ctx => {
      const d = debilitated(ctx), weak = d.filter(x => !x.nb);
      return { on: d.length > 0, why: M('w.end', { x: J(', ', d.map(x => M('w.inSign', { p: x.p, sign: SIGNS[ctx.sign[x.p]] }))) }), cancel: d.length && !weak.length ? M('c.deb') : '' }; } },
    { name: 'Combust planets', kind: 'dosha', group: 'strength', rule: RU('Combust planets'), test: ctx => {
      const w = Object.keys(COMBUST).filter(p => sep(ctx.lon[p], ctx.lon.Sun) < COMBUST[p][ctx.retro[p] ? 1 : 0]);
      return { on: w.length > 0, why: M('w.end', { x: J(', ', w.map(p => M('w.comb', { p, d: sep(ctx.lon[p], ctx.lon.Sun).toFixed(1) }))) }) }; } },
    { name: 'Graha Yuddha (planetary war)', kind: 'dosha', group: 'strength', rule: RU('Graha Yuddha (planetary war)'), test: ctx => {
      const w = []; FIVE.forEach((a, i) => FIVE.slice(i + 1).forEach(b => { const d = sep(ctx.lon[a], ctx.lon[b]); if (d < 1) w.push(M('w.war', { a, b, d: d.toFixed(2) })); }));
      return { on: w.length > 0, why: M('w.end', { x: J(', ', w) }) }; } },
    { name: 'Vargottama', kind: 'yoga', group: 'strength', rule: RU('Vargottama'), test: ctx => {
      const w = SEVEN.filter(p => navamsa(ctx.lon[p]) === ctx.sign[p]).concat(ctx.lagna != null && navamsa(ctx.lagnaLon) === ctx.lagna ? ['Lagna'] : []);
      return { on: w.length > 0, why: M('w.varg', { list: w }) }; } },
    // Lagna-based: need a birth time.
    ...Object.entries(MAHAPURUSHA).map(([p, y]) => ({ name: `${y} yoga`, kind: 'yoga', group: 'lagna', needsTime: true,
      rule: M('rule.mp', { p }), test: ctx => {
        const dg = dignity(p, ctx.sign[p]), h = hFrom(ctx.sign[p], ctx.lagna);
        return { on: (dg === 'own' || dg === 'exalted') && KENDRA.includes(h), why: M(dg === 'own' ? 'w.mp.own' : 'w.mp.ex', { p, sign: SIGNS[ctx.sign[p]], h }) }; } })),
    { name: 'Raja yoga', kind: 'yoga', group: 'lagna', needsTime: true, rule: RU('Raja yoga'), test: ctx => {
      const K = [1, 4, 7, 10].map(h => [h, lordOf(ctx, h)]), T = [1, 5, 9].map(h => [h, lordOf(ctx, h)]), w = [], seen = new Set();
      for (const [kh, kl] of K) for (const [th, tl] of T) {
        if (kl === tl) {
          const at = hFrom(ctx.sign[kl], ctx.lagna); // a yogakaraka counts only when placed in a kendra or trikona
          if (kh !== 1 && th !== 1 && [1, 4, 5, 7, 9, 10].includes(at) && !seen.has(kl)) { seen.add(kl); w.push(M('w.yk', { p: kl, a: kh, b: th, h: at })); }
          continue;
        }
        const key = [kl, tl].sort().join();
        if (ctx.sign[kl] === ctx.sign[tl] && !seen.has(key)) { seen.add(key); w.push(M('w.raja', { k: kl, kh, t: tl, th, sign: SIGNS[ctx.sign[kl]] })); }
      }
      return { on: w.length > 0, why: M('w.end', { x: J('; ', w) }) }; } },
    { name: 'Vipreet Raja yoga', kind: 'yoga', group: 'lagna', needsTime: true, rule: RU('Vipreet Raja yoga'), test: ctx => {
      const w = [[6, 'Harsha'], [8, 'Sarala'], [12, 'Vimala']].filter(([h]) => [6, 8, 12].includes(hFrom(ctx.sign[lordOf(ctx, h)], ctx.lagna)))
        .map(([h, n]) => M('w.vip', { name: n, lord: lordOf(ctx, h), h, at: hFrom(ctx.sign[lordOf(ctx, h)], ctx.lagna) }));
      return { on: w.length > 0, why: M('w.end', { x: J('; ', w) }) }; } },
    kartari('Paap Kartari dosha', 'dosha', ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu']),
    kartari('Shubh Kartari yoga', 'yoga', ['Moon', 'Mercury', 'Jupiter', 'Venus']),
  ];

  // Runs every check; status is present, cancelled, absent or untested (needs a birth time).
  function yogas(ctx) {
    return YOGAS.map(y => {
      if (y.needsTime && ctx.lagna == null) return { name: y.name, kind: y.kind, group: y.group, rule: y.rule, status: 'untested', why: '' };
      const r = y.test(ctx);
      return { name: y.name, kind: y.kind, group: y.group, rule: y.rule, status: !r.on ? 'absent' : r.cancel ? 'cancelled' : 'present', why: r.why, cancel: r.cancel || '' };
    });
  }

  root.Astro = { yogas, yogaContext, YOGAS, dignity, EXALT, LORD, pitraDosha, kaalSarp, dhaiya, sadeSati, saturnSegments, gunaMilan, YONI_T, NAK_YONI, NAK_GANA, nadiOf, manglik, navamsa, SIGNS, BODIES, NAKS, DASA, norm, zoneOffset, localToUtc, ayanamsa, angles, chart, aspects, lon, nakshatra, dashas };
  if (typeof module !== 'undefined') module.exports = root.Astro;
})(typeof window !== 'undefined' ? window : globalThis);
