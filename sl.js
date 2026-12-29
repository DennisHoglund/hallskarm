// SL-avgångar från Trafiklabs SL Transport-API (ingen nyckel behövs).
// Varje vald hållplats hämtas för sig och filtreras på valda trafikslag.
window.HallSL = (function () {
  const $ = (id) => document.getElementById(id);
  const LAGE = { METRO: 'Tunnelbana', BUS: 'Buss', TRAIN: 'Pendeltåg', TRAM: 'Spårväg', SHIP: 'Båt', FERRY: 'Båt', TAXI: 'Anropsstyrd' };
  const RADER = { 1: 5, 2: 3, 3: 2 };
  const GANGTID = 3; // minuter till hållplatsen om inget annat är valt

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // SL ger lokal tid utan zon
  function lokal(s) {
    const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) : null;
  }

  async function hamtaEn(hp) {
    const url = window.HALL_CONFIG.api.slAvgangar.replace('{id}', encodeURIComponent(hp.id));
    const res = await fetch(url);
    if (!res.ok) throw new Error('SL svarade ' + res.status);
    const data = await res.json();
    const lagen = new Set(hp.lagen && hp.lagen.length ? hp.lagen : Object.keys(LAGE));
    if (lagen.has('SHIP')) lagen.add('FERRY');
    return (data.departures || [])
      .filter((d) => d.line && lagen.has(d.line.transport_mode))
      .map((d) => ({
        linje: d.line.designation || String(d.line.id || ''),
        linjeId: d.line.id,
        lage: d.line.transport_mode,
        grupp: d.line.group_of_lines || '',
        mal: d.destination || '',
        lageplats: d.stop_point && d.stop_point.designation ? d.stop_point.designation : '',
        tid: lokal(d.expected || d.scheduled),
        planerad: lokal(d.scheduled),
        visning: d.display || '',
        installd: d.state === 'CANCELLED' || (d.journey && d.journey.state === 'CANCELLED')
      }))
      .filter((d) => d.tid)
      .sort((a, b) => a.tid - b.tid);
  }

  async function hamta(hallplatser) {
    return Promise.all(hallplatser.map(async (hp) => {
      try { return { hp, avgangar: await hamtaEn(hp), fel: null }; } catch (e) { return { hp, avgangar: null, fel: e.message || String(e) }; }
    }));
  }

  // ---------- Störningar ----------
  // Hämtar störningar för valda trafikslag och behåller dem som rör linjerna i avgångarna
  // eller hållplatserna. Hissar och rulltrappor tas bort – de är för många och sällan viktiga här.
  const BORT = /hiss|rulltrapp|ramp ur funktion/i;

  async function hamtaStorningar(hallplatser, resultat) {
    const lagen = new Set();
    hallplatser.forEach((hp) => (hp.lagen && hp.lagen.length ? hp.lagen : Object.keys(LAGE)).forEach((l) => lagen.add(l)));
    if (lagen.has('SHIP')) lagen.add('FERRY');
    const q = Array.from(lagen).map((l) => 'transport_mode=' + encodeURIComponent(l)).join('&');
    const res = await fetch(window.HALL_CONFIG.api.slStorningar + '?future=false' + (q ? '&' + q : ''));
    if (!res.ok) throw new Error('SL-störningar svarade ' + res.status);
    const data = await res.json();
    const linjer = new Set();
    (resultat || []).forEach((r) => (r.avgangar || []).forEach((d) => { if (d.linjeId != null) linjer.add(String(d.linjeId)); }));
    const namn = hallplatser.map((hp) => String(hp.namn || '').toLowerCase());
    const nu = Date.now();
    return (Array.isArray(data) ? data : [])
      .map((m) => {
        const v = (m.message_variants || []).find((x) => x.language === 'sv') || (m.message_variants || [])[0] || {};
        const scope = m.scope || {};
        const pub = m.publish || {};
        return {
          id: m.deviation_case_id || m.id || v.header,
          rubrik: String(v.header || '').trim(),
          linjer: (scope.lines || []).map((l) => ({ id: String(l.id), linje: l.designation || String(l.id), lage: l.transport_mode })),
          hallplatser: (scope.stop_areas || []).map((a) => String(a.name || '').toLowerCase()),
          fran: lokal(pub.from), till: lokal(pub.upto),
          viktig: (m.priority && m.priority.importance_level) || 0
        };
      })
      .filter((m) => m.rubrik && !BORT.test(m.rubrik))
      .filter((m) => !m.fran || m.fran <= nu)
      .filter((m) => m.linjer.some((l) => linjer.has(l.id)) || m.hallplatser.some((h) => namn.indexOf(h) >= 0))
      .sort((a, b) => b.viktig - a.viktig);
  }

  let storningar = [], storningsIndex = 0, storningsTimer = null;
  function sattStorningar(lista) {
    storningar = lista || [];
    if (storningsIndex >= storningar.length) storningsIndex = 0;
    clearInterval(storningsTimer);
    if (storningar.length > 1) storningsTimer = setInterval(() => { storningsIndex = (storningsIndex + 1) % storningar.length; ritaStorning(); }, 8000);
  }

  function ritaStorning() {
    const el = $('sl-storning');
    const m = storningar[storningsIndex];
    el.hidden = !m;
    if (!m) return;
    $('sl-storning-linjer').textContent = linjeText(m);
    $('sl-storning-text').textContent = m.rubrik;
    $('sl-storning-text').title = m.rubrik;
    const n = new Date();
    const till = m.till && m.till > n && m.till - n < 24 * 3600 * 1000 ? 'till ca ' + String(m.till.getHours()).padStart(2, '0') + ':' + String(m.till.getMinutes()).padStart(2, '0') : '';
    $('sl-storning-till').textContent = till;
    $('sl-storning-antal').textContent = storningar.length > 1 ? (storningsIndex + 1) + '/' + storningar.length : '';
  }

  // "Linje 2 och 6:" – bara linjer som går från de valda hållplatserna
  let egnaLinjer = new Set();
  function linjeText(m) {
    const l = Array.from(new Set(m.linjer.filter((x) => egnaLinjer.has(x.id)).map((x) => x.linje)));
    if (!l.length) return 'Störning:';
    if (l.length > 4) return 'Flera linjer:';
    return 'Linje ' + (l.length > 1 ? l.slice(0, -1).join(', ') + ' och ' : '') + l[l.length - 1] + ':';
  }

  function stord(d) {
    return storningar.some((m) => m.linjer.some((l) => l.id === String(d.linjeId)));
  }

  function minuter(tid, nu) {
    const diff = (tid - nu) / 60000;
    if (diff < 1) return { text: 'Nu', nu: true };
    if (diff < 60) return { text: Math.floor(diff) + ' min', nu: false };
    return { text: String(tid.getHours()).padStart(2, '0') + ':' + String(tid.getMinutes()).padStart(2, '0'), nu: false };
  }

  function metroKlass(grupp) {
    const g = grupp.toLowerCase();
    if (g.includes('grön')) return ' gron';
    if (g.includes('röd')) return ' rod';
    if (g.includes('blå')) return ' bla';
    return '';
  }

  // Trafikslaget står bara när det inte är buss, läget/spåret när SL anger det
  function lageText(d) {
    const delar = [];
    if (d.lage !== 'BUS') delar.push(LAGE[d.lage] || d.lage);
    if (d.lageplats) delar.push((d.lage === 'METRO' || d.lage === 'TRAIN' ? 'spår ' : 'läge ') + d.lageplats);
    return delar.join(' · ');
  }

  function gangtid(hp) { return hp && hp.gangtid != null && isFinite(hp.gangtid) ? Number(hp.gangtid) : GANGTID; }

  // En rad per linje och riktning. "nasta" är första turen man hinner till, "missad" den närmast
  // före (för sent eller inställd) och "sedan" turen efter.
  function gruppera(avgangar, gang, n) {
    const grupper = new Map();
    avgangar.filter((d) => d.tid - n > -60000).forEach((d) => {
      const k = d.lage + '|' + d.linje + '|' + d.mal;
      if (!grupper.has(k)) grupper.set(k, []);
      grupper.get(k).push(d);
    });
    const hinner = (d) => !d.installd && Math.floor((d.tid - n) / 60000) >= gang;
    return Array.from(grupper.values()).map((turer) => {
      const i = turer.findIndex(hinner);
      if (i < 0) return { nasta: turer[turer.length - 1], missad: null, sedan: null, hinner: false };
      return { nasta: turer[i], missad: i > 0 ? turer[i - 1] : null, sedan: turer.slice(i + 1).find((d) => !d.installd) || null, hinner: true };
    }).sort((a, b) => (b.hinner - a.hinner) || (a.nasta.tid - b.nasta.tid));
  }

  function radHtml(g, n) {
    const d = g.nasta;
    const m = minuter(d.tid, n);
    const klass = d.lage === 'METRO' ? 'linje metro' + metroKlass(d.grupp) : 'linje';
    const info = [lageText(d), g.sedan ? 'sedan ' + minuter(g.sedan.tid, n).text : ''].filter(Boolean).join(' · ');
    const tid = d.installd ? 'Inställd' : /min$/.test(m.text) ? m.text.replace(' min', '') + '<span class="enhet"> min</span>' : m.text;
    const missad = g.missad ? `<span class="missad${g.missad.installd ? ' installd' : ''}" aria-label="${g.missad.installd ? 'inställd' : 'hinner inte'}">${minuter(g.missad.tid, n).text.replace(' min', '')}</span>` : '';
    return `<div class="avg${g.hinner ? '' : ' forsent'}" data-lage="${esc(d.lage)}"><div class="${klass}">${esc(d.linje)}</div>` +
      `<div class="mal"><b>${esc(d.mal)}</b>${stord(d) ? '<i class="storning-prick" role="img" aria-label="Störning"></i>' : ''}<span>${esc(info)}</span></div>` +
      missad + `<div class="min${d.installd ? ' installd' : m.nu ? ' nu' : ''}">${tid}</div></div>`;
  }

  function rita(resultat, nu) {
    const n = nu || new Date();
    const lista = $('sl-lista');
    if (!resultat.length) {
      lista.innerHTML = '<div class="tom"><span>Välj vilka hållplatser som ska visas.</span>' +
        '<button type="button" class="knapp" id="sl-valj">Välj hållplats</button></div>';
      $('sl-storning').hidden = true;
      return;
    }
    egnaLinjer = new Set();
    resultat.forEach((r) => (r.avgangar || []).forEach((d) => { if (d.linjeId != null) egnaLinjer.add(String(d.linjeId)); }));
    ritaStorning();
    const max = RADER[resultat.length] || 2;
    const valda = window.HallInst.hamta().hallplatser;
    lista.innerHTML = resultat.map((r) => {
      const gang = gangtid(valda.find((h) => h.id === r.hp.id) || r.hp);
      let rader;
      if (r.avgangar === null) rader = '<div class="tom">Kunde inte hämta avgångar.</div>';
      else rader = gruppera(r.avgangar, gang, n).slice(0, max).map((g) => radHtml(g, n)).join('') || '<div class="tom">Inga avgångar den närmaste timmen.</div>';
      return `<div class="hp" data-hp="${esc(r.hp.id)}"><div class="hp-huvud"><b class="hp-namn">${esc(r.hp.namn)}</b>` +
        `${gang ? `<span class="hp-gang">${gang} min att gå</span>` : ''}</div>${rader}</div>`;
    }).join('');
    anpassa(lista);
  }

  // Ta bort rader som inte får plats (mindre skärmar, Safari med adressfält) – aldrig halva rader
  function anpassa(lista) {
    let varv = 0;
    while (lista.scrollHeight > lista.clientHeight + 1 && varv++ < 30) {
      const grupper = Array.from(lista.querySelectorAll('.hp')).filter((g) => g.querySelectorAll('.avg').length > 1);
      if (!grupper.length) break;
      // Ta från den hållplats som har flest rader kvar
      grupper.sort((a, b) => b.querySelectorAll('.avg').length - a.querySelectorAll('.avg').length);
      const rader = grupper[0].querySelectorAll('.avg');
      rader[rader.length - 1].remove();
    }
  }

  return { hamta, rita, minuter, gruppera, gangtid, LAGE, hamtaStorningar, sattStorningar };
})();
