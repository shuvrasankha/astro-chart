// Translations. Every sentence is a whole template with named placeholders, so each language can order words its own way.
// t(key, params) renders in the chosen language, te(...) always in English (the Claude prompt is built in English).
// A param can be: a string (looked up in the language's terms, e.g. planet and sign names), a number, an array
// (joined with the language's list rule), a message {k, p} (rendered recursively) or {join, items}.
// Placeholder formats: {x|ord} ordinal (English only; other languages phrase around it), {x|cap} capital first letter, {x|lc} lower case.
(function (root) {
  const L10N = root.L10N = root.L10N || {};
  // Languages offered in the switch, in order. Each one except English lives in lang/<code>.js and sets L10N[code].
  const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['bn', 'বাংলা'], ['mr', 'मराठी'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'], ['gu', 'ગુજરાતી']];

  const TRAIT = [
    'bold, direct and quick to start things; you lead with courage and lose interest in waiting',
    'steady, sensual and loyal; you build slowly and want comfort, beauty and things that last',
    'curious, witty and restless; you think by talking and need variety and ideas',
    'protective, intuitive and deeply feeling; home and the people you call family come first',
    'warm, proud and expressive; you need to create, be seen and be generous',
    'precise, helpful and observant; you improve whatever you touch and notice every detail',
    'gracious, fair and relationship-minded; you seek balance, beauty and a good partner',
    'intense, private and perceptive; you go deep, trust slowly and transform through crisis',
    'adventurous, honest and hopeful; you need freedom, meaning and a far horizon',
    'ambitious, patient and responsible; you climb steadily and respect what is earned',
    'independent, inventive and humane; you think ahead of your time and value friendship',
    'imaginative, compassionate and porous; you feel everything and live close to dreams and art'];
  const AREA = {Sun:'your core self and vitality',Moon:'your emotions and what makes you feel safe',Mercury:'how you think, learn and talk',Venus:'how you love and what you value',Mars:'how you act, compete and desire',Jupiter:'where you grow and find luck',Saturn:'where you meet tests and build mastery',Uranus:'where you break rules and want freedom',Neptune:'where you dream, idealise and blur lines',Pluto:'where you go through deep change and find power','North Node':'the direction your life keeps pulling you',Ascendant:'how you come across and approach life',Midheaven:'your public path and calling'};
  const DRIVE = {Sun:'energy and attention',Moon:'moods and needs that pass within a day or two',Mercury:'conversations, messages and decisions',Venus:'affection, pleasure and money',Mars:'drive, heat and impatience',Jupiter:'growth, opportunity and optimism',Saturn:'pressure, limits and lasting results',Uranus:'surprises, breaks and sudden change',Neptune:'inspiration, confusion and longing',Pluto:'deep change and power dynamics','North Node':'turning points'};
  const HOUSE = ['self, body and fresh starts','money, possessions and self-worth','communication, siblings and short trips','home, family and roots','romance, creativity, children and play','work, health and daily routine','partnerships, marriage and open rivals','shared money, intimacy and transformation','travel, study, belief and the big picture','career, reputation and status','friends, groups and future hopes','rest, solitude, the hidden and the spiritual'];
  const TONE = {conjunct:['merges with','a strong new chapter'],sextile:['opens a door for','an easy chance, if you take it'],square:['presses on','friction that forces a move'],trine:['flows into','help that arrives with little effort'],opposite:['pulls against','a need to balance yourself with others']};
  const NAKT = ['swift, healing and pioneering; you start fast and help others recover','intense and enduring; you carry heavy things and see them through','sharp and purifying; you cut away what is false','fertile, charming and steady; you grow beauty and comfort','searching and gentle; you are always seeking the next thing','stormy and clearing; you learn through upheaval and renewal','returning and hopeful; you bounce back and come home again','nourishing and devoted; you protect and feed what you love','penetrating and hypnotic; you read people and hold on tight','regal and ancestral; you honour lineage and want respect','pleasure-loving and creative; you need rest, romance and play','generous and dependable; you keep promises and build partnerships','skilful and clever with your hands; you make things work','brilliant and artistic; you design, build and shine','independent and flexible; you bend like grass and find your own way','determined and goal-driven; you fix on a target and reach it','loyal and devoted in friendship; you thrive through cooperation','protective and senior; you take charge and guard others','rooted and radical; you dig to the root of things','invincible and persuasive; you purify and win people over','lasting and principled; your victories come late and stay','listening and learned; you gather knowledge and connect people','prosperous and musical; you have rhythm, wealth and drive','healing and secretive; you hold a hundred cures and a private world','fiery and idealistic; you burn for a cause','deep, wise and calm; you go slowly into the depths','gentle, safe and nurturing; you guide travellers and end journeys well'];
  const DASAT = {Ketu:'detachment, spiritual search and sudden endings',Venus:'love, comfort, art, marriage and money',Sun:'authority, recognition, father and health',Moon:'emotions, home, mother and public life',Mars:'energy, courage, property and conflict',Rahu:'ambition, obsession, foreign ties and unusual rises',Jupiter:'wisdom, children, teachers and expansion',Saturn:'discipline, hard work, delays and lasting reward',Mercury:'learning, business, speech and trade'};
  const keyed = (pre, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [pre + k, v]));

  const T = {
    ...keyed('trait.', TRAIT), ...keyed('area.', AREA), ...keyed('drive.', DRIVE), ...keyed('house.', HOUSE), ...keyed('nakt.', NAKT), ...keyed('dasat.', DASAT),
    // Transits: one whole sentence per aspect type.
    ...Object.fromEntries(Object.entries(TONE).map(([k, [v, e]]) => ['tr.s.' + k, `Today's {p} ${v} {area}: ${e}. Expect it through {drive}.`])),
    'lang.label': 'Language',
    // Chart header and core cards
    'who.sample': 'Sample chart: ', 'who': '{when}, {time}, {place} · {zod}', 'who.notime': '{when}, time unknown, {place} · {zod}',
    'zod.s': 'Vedic', 'zod.t': 'Western',
    'core.t': '{sun} Sun, {moon} Moon, {asc} rising', 'core.t.notime': 'Your Sun and Moon',
    'core.k.Sun': 'Who you are', 'core.k.Moon': 'What you need', 'core.k.Rising': 'How you meet the world',
    'core.kicker': '{n} · {k}',
    'core.Sun': 'At heart you are {trait}.', 'core.Moon': 'Emotionally you are {trait}.', 'core.Rising': 'People first meet someone {trait}.',
    'core.pos': '{deg} {sign}', 'core.posH': '{deg} {sign}, {h|ord} house',
    'core.unk.k': 'Rising · unknown', 'core.unk.p': 'Your rising sign and houses need a birth time. Without one, the Moon may also be a few degrees off.',
    'pt.note': 'Each house is one area of life, counted from your rising sign. ℞ means the planet seemed to move backwards, which turns its effect inward.',
    'pt.note.notime': 'Houses need a birth time, so they are left out. ℞ means the planet seemed to move backwards, which turns its effect inward.',
    'el.t': 'Mostly {el|lc}',
    'pl.b': '{planet} in {sign}', 'pl.bH': '{planet} in {sign}, {h|ord} house',
    'pl.s': '{area|cap}: {trait}.', 'pl.sH': '{area|cap}: {trait}, shown in {house}.',
    // Today and the year
    'today.note': "{date}: the planets in today's sky, measured against your birth chart. The closest contacts are listed first and matter most.",
    'tr.b': "Today's {p} and your {q}", 'tr.exact': ' · exact now', 'tr.none': 'A quiet sky: no close contacts to your chart today.',
    'yr.house': '{h|ord} house', 'yr.Jupiter': 'Growth and luck come through {house}.', 'yr.Saturn': 'Hard work and patience are asked of you in {house}.',
    'yr.note': 'Counted from your Sun sign because the birth time is unknown.',
    // Kundli captions
    'kc.moon': "Moon chart: your Moon's sign, {sign}, is the top box. It shows your mind, feelings and daily life, and stays right even if your birth time is a little off.",
    'kc.moonLg': "Moon chart: your Moon's sign, {sign}, is the top box, and Lg marks your rising sign. It shows your mind, feelings and daily life, and stays right even if your birth time is a little off.",
    'kc.d9.notime': 'This chart needs an exact birth time, so here it is only a rough guide.',
    'kc.d9': 'Navamsa Lagna {sign}. This chart is read for marriage, partners and how strong each planet really is. It changes every few minutes, so it needs an exact birth time.',
    'kc.d1.notime': "Birth time unknown, so your Moon's sign is used as the top box. Each box is one area of life, going anticlockwise; the small numbers are signs (1 Aries … 12 Pisces). Ra and Ke are Rahu and Ketu; ℞ means moving backwards.",
    'kc.d1': 'Your rising sign (Lagna) is {sign}, the top diamond. Each box is one area of life, going anticlockwise; the small numbers are signs (1 Aries … 12 Pisces). Ra and Ke are Rahu and Ketu; ℞ means moving backwards.',
    // Manglik
    'mang.none.t': 'Not Manglik', 'mang.none.x': 'Mars is not in a Manglik position, so this dosha does not affect your marriage.',
    'mang.full.t': 'Manglik', 'mang.full.x': 'Mars is in a Manglik position from your rising sign. Tradition suggests a partner who is also Manglik, and says the effect softens after age 28.',
    'mang.mild.t': 'Mildly Manglik', 'mang.mild.x': 'Mars is in a Manglik position only when counted from your Moon or Venus, not from your rising sign. This is a partial (anshik) dosha, which most astrologers see as mild.',
    'mang.cancelled.t': 'Manglik, cancelled', 'mang.cancelled.x': 'Mars is in a Manglik position, but another placement in your chart cancels it, so it is treated as having no effect.',
    'mang.notime': ' Birth time unknown, so only the Moon and Venus could be checked.',
    'mang.from': 'From {from}: Mars in {h|ord} house', 'mang.hit': 'A Manglik house.', 'mang.clear': 'Clear.', 'mang.cancel': 'Cancellation', 'mang.cancels': '{list}.',
    'mc.exalt': 'Mars is exalted in {sign}', 'mc.own': 'Mars is in its own sign, {sign}', 'mc.jupWith': 'Jupiter sits with Mars', 'mc.jupAsp': 'Jupiter aspects Mars (its {h}th-house aspect)',
    // Sade Sati and Dhaiya
    'ss.rising.n': 'the rising phase', 'ss.peak.n': 'the peak phase', 'ss.setting.n': 'the setting phase',
    'ss.rising.short': 'rising phase', 'ss.peak.short': 'peak phase', 'ss.setting.short': 'setting phase',
    'ss.rising.x': 'Saturn is in the sign before your Moon. The first phase often brings mounting pressure, expenses and restlessness.',
    'ss.peak.x': 'Saturn is on your Moon sign. The middle, most intense phase tests health, peace of mind and responsibilities.',
    'ss.setting.x': 'Saturn is in the sign after your Moon. In the last phase the strain eases and lessons start to pay off, though money and family still need care.',
    'ss.t.in': 'In Sade Sati, {phase}', 'ss.t.not': 'Not in Sade Sati',
    'ss.x.in': '{desc} This Sade Sati runs until {date}.',
    'ss.x.next': 'Your next Sade Sati begins in {start}, when Saturn enters {sign}, and lasts until {end}.',
    'ss.x.none': 'No further Sade Sati falls within a hundred years of your birth.',
    'ss.moon': ' Moon sign {sign} (sidereal).',
    'sat.notime': ' Birth time unknown: if your Moon sits near the edge of its sign, these dates may belong to the next sign.',
    'ss.from.rising': 'Rising from {date}', 'ss.from.peak': 'Peak from {date}', 'ss.from.setting': 'Setting from {date}', 'ss.phases': '{list}.',
    'per.range': '{a} to {b}', 'per.atBirth': ', under way at birth', 'per.ages': ' · ages {a} to {b}', 'per.now': ' · now',
    'dh.4th.x': 'Saturn is in the 4th sign from your Moon. It tests home, mother, property and peace of mind.',
    'dh.8th.x': 'Saturn is in the 8th sign from your Moon, the heavier of the two. It is linked to health, sudden obstacles and hidden worries.',
    'dh.t.in': 'In Dhaiya, {name}', 'dh.t.not': 'Not in Dhaiya',
    'dh.x.in': '{desc} It runs until {date}.',
    'dh.x.next': 'Your next Dhaiya is {name} ({where}), from {start} to {end}.',
    'dh.x.none': 'No further Dhaiya falls within a hundred years of your birth.',
    'dh.where.4th': 'Saturn 4th from your Moon', 'dh.where.8th': 'Saturn 8th from your Moon', 'dh.item': '{name}, {where}.',
    // Kaal Sarp
    'ks.side.rahu-ketu': 'from Rahu round to Ketu', 'ks.side.ketu-rahu': 'from Ketu round to Rahu (the side some call Kaal Amrit yoga)',
    'ks.t.full': '{type} Kaal Sarp', 'ks.t.fullNoType': 'Kaal Sarp', 'ks.t.partial': 'Partial Kaal Sarp', 'ks.t.none': 'No Kaal Sarp',
    'ks.x.none': 'Your planets sit on both sides of Rahu and Ketu, so there is no Kaal Sarp dosha.',
    'ks.x.full': 'All seven planets sit on one side, between Rahu and Ketu.',
    'ks.x.partial': 'Six planets sit on one side, between Rahu and Ketu, but {planet} sits on the other, so many astrologers see this as weak or not applying.',
    'ks.x.trad': ' Tradition links Kaal Sarp to delays and struggle followed by late, hard-won success.',
    'ks.x.type': ' Its type is {type}, and its effect falls on {house}.',
    'ks.x.notime': " Birth time unknown, so the type, which depends on Rahu's house, can't be named.",
    'ks.axis': 'Rahu at {r}, Ketu at {k}', 'ks.axis.s': 'The axis that splits the chart in two.', 'ks.pl': '{planet} at {pos}',
    'ks.rk': 'Rahu-to-Ketu side.', 'ks.kr': 'Ketu-to-Rahu side.',
    // Pitra
    'pd.t.none': 'No Pitra dosha', 'pd.t.mild': 'Mild Pitra dosha', 'pd.t.strong': 'Pitra dosha',
    'pd.x.none': 'None of the usual signs of Pitra dosha appear in your chart.',
    'pd.x.one': "Your chart shows one of the usual signs of Pitra dosha, ancestral karma said to weigh on the father's line, children and luck until it is honoured, traditionally through shraddha and offerings to ancestors.",
    'pd.x.many': "Your chart shows {n} of the usual signs of Pitra dosha, ancestral karma said to weigh on the father's line, children and luck until it is honoured, traditionally through shraddha and offerings to ancestors.",
    'pd.notime': ' Birth time unknown, so only the Sun checks could be made; the 9th-house checks need a Lagna.',
    'pd.sunRahu': 'Sun with Rahu', 'pd.sunKetu': 'Sun with Ketu', 'pd.sunSaturn': 'Sun with Saturn', 'pd.rahu9': 'Rahu in the 9th house', 'pd.ketu9': 'Ketu in the 9th house',
    'pd.lordRahu': '9th lord {lord} with Rahu', 'pd.lordKetu': '9th lord {lord} with Ketu', 'pd.lordRahu.g': '9th lord with Rahu', 'pd.lordKetu.g': '9th lord with Ketu',
    'pd.present': 'Present.', 'pd.skip': 'Not checked: needs a birth time.', 'pd.absent': 'Not present.',
    // Yoga and dosha lists
    'yg.found1': '{n} yoga found', 'yg.foundN': '{n} yogas found', 'yg.none': 'No yogas found',
    'od.found1': '{n} dosha found', 'od.foundN': '{n} doshas found', 'od.none': 'No doshas found',
    'yl.cx': ', {n} cancelled', 'yl.cxTag': ' · cancelled', 'yl.cancel': ' Cancelled: {x}',
    'yl.absent': 'Not present: {names}.', 'yl.untested': 'Not checked, needs a birth time: {names}.', 'yl.rules': 'Rules used', 'yl.rule': '{name}:',
    // Nakshatra and dashas
    'nak.x': 'Part {pada} of 4, ruled by {lord}. Your mind is {trait}.', 'nak.notime': ' Birth time unknown, so the Moon may sit in the next or previous nakshatra.',
    'nak.more': '{k} in {nak}, pada {pada}', 'nak.trait': '{trait|cap}.',
    'ds.t': '{md} period, {ad} sub-period', 'ds.t0': 'Kundli, nakshatra and dashas',
    'ds.sub': 'Inside {lord}: {themes}', 'ds.now': 'Now: {lord} brings {themes}, until {date}.',
    // Matching
    'm.bride': 'Bride', 'm.groom': 'Groom', 'm.use': 'Use the chart above', 'm.notime': 'Birth time unknown',
    'm.err': '{who}: {msg}',
    'm.sample': 'Sample match · ', 'm.who': 'Bride: {bn} Moon in {bs} · Groom: {gn} Moon in {gs}',
    'm.total': '{t} of 36',
    'm.v.low': 'Below 18: tradition does not recommend this match without remedies.',
    'm.v.ok': 'An acceptable match: 18 to 24 points is the common threshold for going ahead.',
    'm.v.good': 'A good match: 25 to 32 points.', 'm.v.great': 'An excellent match: 33 points or more.',
    'm.f.nadi': 'Nadi dosha', 'm.f.nadi.x': 'Both Moons fall in {nadi} nadi. Tradition treats this as the most serious mismatch, tied to health and children, unless a cancellation applies.',
    'm.f.bhakoot': 'Bhakoot dosha', 'm.f.bhakoot.x': 'The Moon signs sit {a}/{b} from each other, a placement linked to strain on family finances and growth.',
    'm.f.mang': 'Manglik', 'm.f.mang.bal': 'Balanced: the bride is {b|lc} and the groom is {g|lc}.',
    'm.f.mang.mis': 'Mismatch: the bride is {b|lc} and the groom is {g|lc}. Tradition prefers both or neither to be Manglik.',
    'm.f.notime': 'Birth time unknown', 'm.f.notime.x': 'Noon was used. The Moon moves about 13° a day, so its nakshatra, and the score, may differ.',
    'k.score': '{s} / {m}', 'k.line': '{about|cap}. Bride {b}, groom {g}.',
    'k.about.Varna': 'spiritual and working temperament', 'k.about.Vashya': 'mutual attraction and influence', 'k.about.Tara': 'luck and wellbeing for each other',
    'k.about.Yoni': 'physical and intimate compatibility', 'k.about.Graha Maitri': 'friendship between your Moon-sign lords, the meeting of minds',
    'k.about.Gana': 'nature and temperament', 'k.about.Bhakoot': 'family welfare, money and growth together', 'k.about.Nadi': 'health and children',
    // Errors
    'e.date': 'Enter the date of birth.', 'e.time': 'Enter the birth time, or tick "I don\'t know the birth time".',
    'e.place': 'Pick a city from the list, or enter latitude and longitude.', 'e.year': 'Pick a year between 1700 and 2100.',
    // Birth sky, life ribbon, match ring, chart card
    'sky.a': 'The sky over the birthplace at the moment of birth', 'sky.N': 'N', 'sky.E': 'E', 'sky.S': 'S', 'sky.W': 'W',
    'sky.cap': 'The sky over {place} at the moment of birth, with the horizon along the foot and planets above it marked.',
    'sky.below': ' Below the horizon: {list}.', 'sky.day': ' The Sun was up, so in daylight these stars were hidden.', 'sky.noon': ' Birth time unknown, so the sky at noon is shown.',
    'rb.h': 'Your life at a glance', 'rb.lede': "Which planet's period you are in at each age, and the years when Saturn tests you (Sade Sati and Dhaiya).",
    'rb.md': 'Mahadasha', 'rb.age': 'Age', 'rb.now': 'Now, age {age}',
    'm.ring': 'Score ring: {t} of 36 points, each kuta in its own colour', 'card.go': 'Save chart card',
    // Map picker
    'map.open': 'Pick on map', 'map.h': 'Pick your place of birth', 'map.help': 'Drag to move, scroll or pinch to zoom, tap to drop the pin. Arrow keys move, + and − zoom, Enter drops the pin in the middle.',
    'map.in': 'Zoom in', 'map.out': 'Zoom out', 'map.use': 'Use this place', 'map.cancel': 'Cancel', 'map.a': 'World map',
    'map.none': 'Tap the map to drop a pin.', 'map.at': '{lat}, {lng}. Nearest listed city: {city}, {km} km away.',
    'map.zone': 'Time zone taken from the nearest listed city, {city}. Check it if you were born near a border.',
    'map.helpW': 'Search for a place, or drag and zoom the map, then tap to drop the pin.', 'map.q': 'Search a place', 'map.go': 'Search',
    'map.nores': 'No places found. Try a nearby town or add the state.', 'map.qfail': 'Search failed. Check your connection and try again.',
    // Reading
    'qa.h': 'Ask about your chart', 'qa.lede': 'Ask as many questions as you like about love, work, family or timing. Claude answers from your chart and remembers the whole conversation, and each chart keeps its own in this browser.', 'qa.clear': 'Start a new conversation',
    'qa.q': 'Your question', 'qa.ph': 'When is a good time to change jobs?', 'qa.go': 'Ask', 'qa.wait': 'Thinking…', 'qa.fail': 'No answer came back. Try asking again.',
    'qa.stop': 'Stop', 'qa.stopped': 'Stopped.', 'qa.cut': 'The answer was cut short. Ask for less at a time.', 'qa.refused': 'Claude could not answer that. Try asking another way.', 'qa.signin': 'Sign in to Claude again, then ask.',
    'qa.s1': 'What does my chart say about my career?', 'qa.s2': 'When is a good time for marriage?', 'qa.s3': 'What should I watch for this year?', 'qa.s4': 'What are my biggest strengths?', 'nav.ask': 'Ask',
    'pz.note': 'Off claude.ai, Claude answers through Puter for free: the first time, sign in or create a free Puter account in the pop-up. Each account gets a free monthly allowance.', 'pz.out': 'Sign out of Puter', 'qa.puterin': 'The Puter sign-in did not finish. Ask again and complete the sign-in in the pop-up; allow pop-ups for this site if your browser blocked it.', 'qa.nocredit': 'Your free Puter allowance for this month is used up. Try again next month or add credit in your Puter account.', 'qa.nonet': 'Could not reach Puter. Check your connection and try again.',
    'v.how': 'How this was worked out', 'mean.Budhaditya yoga': "A sharp, clever mind: good for study, speaking and business.", 'mean.Anapha yoga': "Planets just behind your Moon: good manners, self-respect and a comfortable life.", 'mean.Sunapha yoga': "Planets just ahead of your Moon: money you earn yourself and a good name.", 'mean.Durudhura yoga': "Planets on both sides of your Moon: comfort, wealth and a generous nature.", 'mean.Gaja Kesari yoga': "Jupiter supports your Moon: wisdom, respect and lasting good fortune.", 'mean.Chandra-Mangal yoga': "Moon with Mars: a strong drive to earn money, with a quick temper to watch.", 'mean.Raja yoga': "Your strongest houses join up: a rise in status, success and authority.", 'mean.Vipreet Raja yoga': "Success that grows out of hardship: trouble ends up turning in your favour.", 'mean.Neecha Bhanga Raja yoga': "A weak planet gets rescued: early struggles turn into later success.", 'mean.Vargottama': "The planet is extra steady and strong, so what it stands for works well for you.", 'mean.Exalted planets': "A planet at its strongest: what it stands for comes easily to you.", 'mean.Ruchaka yoga': "A strong Mars: courage, energy and leadership.", 'mean.Bhadra yoga': "A strong Mercury: intelligence, good speech and business sense.", 'mean.Hamsa yoga': "A strong Jupiter: wisdom, kindness and respect from others.", 'mean.Malavya yoga': "A strong Venus: charm, comfort, a love of art and a happy love life.", 'mean.Sasa yoga': "A strong Saturn: discipline, patience and authority, often over others.", 'mean.Shubh Kartari yoga': "Helpful planets on both sides of your rising sign: protection and a smoother life.", 'mean.Gandmool dosha': "Born under a sensitive Moon star. Tradition suggests a small remedy ritual (Gandmool shanti).", 'mean.Amavasya dosha': "Born on a new-moon day: tradition links it to low energy or worry, eased by remedies.", 'mean.Combust planets': "A planet too close to the Sun is weakened, so what it stands for may need more effort.", 'mean.Debilitated planets': "A planet at its weakest: what it stands for may take more work.", 'mean.Graha Yuddha (planetary war)': "Two planets clash up close: one wins, and the other gives weaker results.", 'mean.Grahan dosha': "Sun or Moon with Rahu or Ketu: tradition links it to confusion or worry, eased by remedies.", 'mean.Guru Chandal dosha': "Jupiter with Rahu: good judgement can get clouded, so be careful with advice and shortcuts.", 'mean.Shrapit dosha': "Saturn with Rahu: tradition reads delays and obstacles carried from past karma.", 'mean.Angarak dosha': "Mars with Rahu: anger, rash moves and accidents to guard against.", 'mean.Vish dosha': "Moon with Saturn: tradition links it to sadness or worry; a steady routine helps.", 'mean.Kemadruma dosha': "A lonely Moon: spells of feeling alone or money worries, often softened by the rest of the chart.", 'mean.Paap Kartari dosha': "Harsh planets on both sides of your rising sign: feeling pressed in or held back.", 'rd.wait': 'Reading the chart…', 'rd.rate': 'Too many readings just now. Try again in a minute.', 'rd.fail': 'The reading could not be written. Try again.',
    'rd.h': 'Personality|Love and relationships|Career and money|The year ahead ({yr})|This month|Kundli match',
    // From astro.js: Pitra, yogas and doshas (why, cancel and rule texts)
    'w.conj': '{a} with {list} in {sign}.', 'w.with': '{a} with {b} in {sign}', 'w.end': '{x}.',
    'w.gand': 'Moon in {nak} nakshatra.', 'w.kema': 'No planet in the 2nd or 12th sign from the Moon in {sign}.',
    'c.kema.moon': '{list} in a kendra from the Moon.', 'c.kema.lagna': '{list} in a kendra from the Lagna.', 'c.kema.moonK': 'the Moon is in a kendra from the Lagna.',
    'w.su2': '{list} 2nd from the Moon', 'w.su12': '{list} 12th from the Moon',
    'w.gaja1': 'Jupiter in {sign}, the 1st sign from the Moon.', 'w.gaja': 'Jupiter in {sign}, the {h}th sign from the Moon.',
    'w.amav': 'Born on a new-moon day (Amavasya).',
    'w.inSign': '{p} in {sign}', 'w.nb': '{p} in {sign}: {nb}', 'nb': '{lord}, {role}, is in a kendra from {ref}.',
    'nb.role.deb': 'lord of the debilitation sign', 'nb.role.ex': 'lord of its exaltation sign', 'ref.moon': 'the Moon', 'ref.lagna': 'the Lagna',
    'c.deb': 'Neecha Bhanga applies to each.',
    'w.comb': '{p}, too close to the Sun', 'w.war': '{a} and {b} side by side, competing', 'w.varg': '{list} in the same sign in D1 and D9.',
    'w.mp.own': '{p} in its own sign, {sign}, in house {h}.', 'w.mp.ex': '{p} exalted, {sign}, in house {h}.',
    'w.yk': '{p} rules the {a}th and {b}th houses (yogakaraka) and sits in house {h}',
    'w.raja': '{k} (lord of {kh|ord}) with {t} (lord of {th|ord}) in {sign}',
    'w.vip': '{name}: {lord}, lord of {h|ord}, in house {at}', 'w.kart': '{a} in the 12th, {b} in the 2nd.',
    'rule.Guru Chandal dosha': 'Jupiter in the same sign as Rahu or Ketu.',
    'rule.Grahan dosha': 'Sun or Moon in the same sign as Rahu or Ketu.',
    'rule.Shrapit dosha': 'Saturn in the same sign as Rahu.',
    'rule.Angarak dosha': 'Mars in the same sign as Rahu or Ketu.',
    'rule.Vish dosha': 'Moon in the same sign as Saturn.',
    'rule.Budhaditya yoga': 'Sun and Mercury in the same sign. Common, since Mercury never strays more than 28° from the Sun; stronger when Mercury is not combust.',
    'rule.Chandra-Mangal yoga': 'Moon and Mars in the same sign.',
    'rule.Gandmool dosha': 'Moon in a Gandmool nakshatra: Ashwini, Ashlesha, Magha, Jyeshtha, Mula or Revati (the junctions of water and fire signs).',
    'rule.Kemadruma dosha': "No planet (Mars, Mercury, Jupiter, Venus or Saturn; the Sun, Rahu and Ketu don't count) in the 2nd or 12th sign from the Moon. Cancelled when one of those planets sits in a kendra (1st, 4th, 7th or 10th) from the Moon or the Lagna, or the Moon is in a kendra from the Lagna.",
    'rule.Sunapha yoga': 'A planet (Mars, Mercury, Jupiter, Venus or Saturn) in the 2nd sign from the Moon, and none in the 12th.',
    'rule.Anapha yoga': 'A planet (Mars, Mercury, Jupiter, Venus or Saturn) in the 12th sign from the Moon, and none in the 2nd.',
    'rule.Durudhura yoga': 'A planet (Mars, Mercury, Jupiter, Venus or Saturn) on both sides of the Moon, in the 2nd and 12th signs.',
    'rule.Gaja Kesari yoga': 'Jupiter in a kendra (1st, 4th, 7th or 10th sign) from the Moon.',
    'rule.Amavasya dosha': 'Birth on Amavasya, the 30th tithi: the Moon within the last 12° before it catches up with the Sun.',
    'rule.Exalted planets': 'A planet in its sign of exaltation: Sun in Aries, Moon in Taurus, Mars in Capricorn, Mercury in Virgo, Jupiter in Cancer, Venus in Pisces, Saturn in Libra.',
    'rule.nb': "the lord of the debilitation sign, or the lord of the planet's exaltation sign, in a kendra (1st, 4th, 7th or 10th) from the Lagna or the Moon.",
    'rule.Debilitated planets': "A planet in its sign of debilitation, opposite its exaltation. Cancelled by Neecha Bhanga: the lord of the debilitation sign, or the lord of the planet's exaltation sign, in a kendra (1st, 4th, 7th or 10th) from the Lagna or the Moon.",
    'rule.Combust planets': 'A planet too close to the Sun to show its strength: Moon within 12°, Mars 17°, Mercury 14° (12° retrograde), Jupiter 11°, Venus 10° (8° retrograde), Saturn 15°.',
    'rule.Graha Yuddha (planetary war)': 'Two of Mars, Mercury, Jupiter, Venus and Saturn within 1° of each other. Texts disagree on which planet wins, so none is named here.',
    'rule.Vargottama': 'A planet, or the Lagna, in the same sign in the Rashi (D1) and Navamsa (D9) charts, which strengthens it.',
    'rule.mp': 'One of the Pancha Mahapurusha yogas: {p} in its own or exaltation sign, in a kendra (1st, 4th, 7th or 10th) from the Lagna.',
    'rule.Raja yoga': 'The lord of a kendra (1st, 4th, 7th or 10th house) in the same sign as the lord of a trikona (1st, 5th or 9th), or one planet ruling both a kendra and a trikona other than the 1st (a yogakaraka) placed in a kendra or trikona. Aspects between the lords are not counted.',
    'rule.Vipreet Raja yoga': 'The lord of the 6th, 8th or 12th house placed in the 6th, 8th or 12th: Harsha (6th lord), Sarala (8th lord), Vimala (12th lord). Gains that come through difficulty.',
    'rule.Paap Kartari dosha': 'The Lagna hemmed in by malefics (Sun, Mars, Saturn, Rahu or Ketu) in both the 12th and the 2nd house.',
    'rule.Shubh Kartari yoga': 'The Lagna hemmed in by benefics (Moon, Mercury, Jupiter or Venus) in both the 12th and the 2nd house.',
  };

  // Terms: names that appear as params. English shows them as they are; other languages map each one.
  const TERMS = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto','North Node','Rahu','Ketu','Ascendant','Midheaven','Lagna','Rising',
    'Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces',
    'Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati',
    'conjunct','sextile','square','trine','opposite','Fire','Earth','Air','Water',
    'Guru Chandal dosha','Grahan dosha','Shrapit dosha','Angarak dosha','Vish dosha','Budhaditya yoga','Chandra-Mangal yoga','Gandmool dosha','Kemadruma dosha','Sunapha yoga','Anapha yoga','Durudhura yoga','Gaja Kesari yoga','Amavasya dosha','Exalted planets','Neecha Bhanga Raja yoga','Debilitated planets','Combust planets','Graha Yuddha (planetary war)','Vargottama','Ruchaka yoga','Bhadra yoga','Hamsa yoga','Malavya yoga','Sasa yoga','Raja yoga','Vipreet Raja yoga','Paap Kartari dosha','Shubh Kartari yoga',
    'Harsha','Sarala','Vimala',
    'Anant','Kulik','Vasuki','Shankhpal','Padma','Mahapadma','Takshak','Karkotak','Shankhachood','Ghatak','Vishdhar','Sheshnag',
    'Kantaka Shani','Ashtama Shani',
    'Varna','Vashya','Tara','Yoni','Graha Maitri','Gana','Bhakoot','Nadi',
    'Kshatriya','Vaishya','Shudra','Brahmin','Chatushpada','Manava','Jalachara','Vanachara','Keeta','favourable','unfavourable',
    'Horse','Elephant','Sheep','Serpent','Dog','Cat','Rat','Cow','Buffalo','Tiger','Deer','Monkey','Mongoose','Lion','Deva','Manushya','Rakshasa','Adi','Madhya','Antya'];
  // Kundli and wheel abbreviations.
  const AB = ['Su','Mo','Ma','Me','Ju','Ve','Sa','Ra','Ke','Lg','Asc'];

  const ord = n => n + (['th','st','nd','rd'][n % 10 > 3 || ~~(n / 10) === 1 ? 0 : n % 10]);
  const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);
  const en = L10N.en = { name: 'English', english: 'English', locale: undefined, t: T, terms: {}, ab: {}, ord, list };

  let lang = 'en';
  const cur = () => L10N[lang] || en;
  function fmt(v, f, L) {
    let s;
    if (Array.isArray(v)) s = (L.list || en.list)(v.map(x => fmt(x, '', L)));
    else if (v && typeof v === 'object') s = v.items ? v.items.map(x => fmt(x, '', L)).join(v.join) : tr(v.k, v.p, L);
    else if (typeof v === 'number') s = f === 'ord' ? (L.ord ? L.ord(v) : String(v)) : String(v);
    else s = v == null ? '' : (L.terms[v] ?? String(v));
    if (f === 'cap') s = s.charAt(0).toUpperCase() + s.slice(1);
    if (f === 'lc') s = s.toLowerCase();
    return s;
  }
  function tr(k, p, L) {
    if (k && typeof k === 'object') { p = k.p; k = k.k; }
    let s = L.t[k] ?? en.t[k];
    if (s == null) throw new Error('missing message ' + k);
    return s.replace(/\{(\w+)(?:\|(\w+))?\}/g, (_, n, f) => fmt((p || {})[n], f, L));
  }
  const I18N = root.I18N = {
    LANGS, TERMS, AB, TRAIT, ord,
    get lang() { return lang; },
    set(code) { lang = L10N[code] ? code : 'en'; },
    L: cur,
    t: (k, p) => tr(k, p, cur()),
    te: (k, p) => tr(k, p, en),
    // Any value astro.js returns (message, joined list, plain string) as text.
    m: x => fmt(x, '', cur()),
    me: x => fmt(x, '', en),
    term: x => cur().terms[x] ?? x,
    ab: x => cur().ab[x] ?? x,
    has: k => k in cur().t,
    // Locale for dates: Latin digits everywhere so numbers match the rest of the page.
    locale: () => cur().locale ? cur().locale + '-u-nu-latn' : undefined,
  };
  if (typeof module !== 'undefined') module.exports = I18N;
})(typeof window !== 'undefined' ? window : globalThis);
