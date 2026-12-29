// Väder från Open-Meteo: nuläge, fem dagar framåt och 24 timmar timme för timme.
// Ger också sol upp/ned och dagslängd. Vädervyn i helskärm ligger i vadervy.js.
window.HallVader = (function () {
  const $ = (id) => document.getElementById(id);

  const KODER = {
    0: 'Klart', 1: 'Mestadels klart', 2: 'Halvklart', 3: 'Mulet',
    45: 'Dimma', 48: 'Rimfrost och dimma',
    51: 'Lätt duggregn', 53: 'Duggregn', 55: 'Tätt duggregn', 56: 'Underkylt duggregn', 57: 'Underkylt duggregn',
    61: 'Lätt regn', 63: 'Regn', 65: 'Kraftigt regn', 66: 'Underkylt regn', 67: 'Underkylt regn',
    71: 'Lätt snöfall', 73: 'Snöfall', 75: 'Kraftigt snöfall', 77: 'Snökorn',
    80: 'Regnskurar', 81: 'Regnskurar', 82: 'Kraftiga skurar', 85: 'Snöbyar', 86: 'Kraftiga snöbyar',
    95: 'Åska', 96: 'Åska med hagel', 99: 'Åska med hagel'
  };
  const STRECK = ['N', 'NÖ', 'Ö', 'SÖ', 'S', 'SV', 'V', 'NV'];

  function beskriv(kod) { return KODER[kod] || 'Okänt väder'; }
  function vindriktning(grader) { return STRECK[Math.round(((grader % 360) + 360) % 360 / 45) % 8]; }
  function grad(t) { return String(Math.round(t)).replace('-', '−') + '°'; }
  function tal(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }

  // Open-Meteo ger lokal tid utan zon ("2026-11-08T07:39") – tolkas som lokal tid
  function lokal(s) {
    const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  }

  async function hamta(plats) {
    const p = new URLSearchParams({
      latitude: plats.lat, longitude: plats.lon,
      current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation,relative_humidity_2m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,daylight_duration',
      hourly: 'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover',
      past_days: '1', forecast_days: '7', timezone: 'Europe/Stockholm', wind_speed_unit: 'ms'
    });
    const res = await fetch(window.HALL_CONFIG.api.vader + '?' + p.toString());
    if (!res.ok) throw new Error('Open-Meteo svarade ' + res.status);
    return tolka(await res.json());
  }

  // De kommande 24 timmarna från och med den timme som pågår nu
  function timmar(h, nu) {
    const tider = (h && h.time) || [];
    const n = nu || new Date();
    let start = -1;
    for (let i = 0; i < tider.length; i++) {
      const t = lokal(tider[i]);
      if (t && t <= n && n - t < 3600 * 1000) { start = i; break; }
    }
    if (start < 0) return [];
    const ut = [];
    for (let i = start; i < tider.length && ut.length < 24; i++) {
      ut.push({
        tid: lokal(tider[i]), temp: h.temperature_2m[i], kanns: h.apparent_temperature ? h.apparent_temperature[i] : null,
        mm: h.precipitation ? h.precipitation[i] || 0 : 0, kod: h.weather_code ? h.weather_code[i] : null,
        vind: h.wind_speed_10m ? h.wind_speed_10m[i] : null, byar: h.wind_gusts_10m ? h.wind_gusts_10m[i] : null,
        riktning: h.wind_direction_10m ? h.wind_direction_10m[i] : null,
        moln: h.cloud_cover ? h.cloud_cover[i] : null
      });
    }
    return ut;
  }

  function tolka(j, nu) {
    const c = j.current || {};
    const d = j.daily || {};
    const tider = d.time || [];
    // past_days=1 → index 0 är igår, 1 är idag
    const idag = Math.min(1, tider.length - 1);
    const dagar = [];
    for (let i = idag + 1; i < tider.length && dagar.length < 5; i++) {
      dagar.push({ datum: lokal(tider[i]), kod: d.weather_code[i], lag: d.temperature_2m_min[i], hog: d.temperature_2m_max[i] });
    }
    return {
      nu: {
        temp: c.temperature_2m, kanns: c.apparent_temperature, kod: c.weather_code,
        vind: c.wind_speed_10m, byar: c.wind_gusts_10m, riktning: c.wind_direction_10m,
        nederbord: c.precipitation, fukt: c.relative_humidity_2m
      },
      dagar,
      timmar: timmar(j.hourly, nu),
      sol: tider.length ? {
        upp: lokal(d.sunrise[idag]), ned: lokal(d.sunset[idag]),
        langdSek: d.daylight_duration ? d.daylight_duration[idag] : null,
        igarSek: d.daylight_duration && idag > 0 ? d.daylight_duration[idag - 1] : null
      } : null
    };
  }

  // "duggregn från 03" om det väntas nederbörd inom tolv timmar
  function nastaRegn(tim) {
    const t = (tim || []).slice(1, 13).find((x) => x.mm >= 0.2);
    if (!t) return '';
    return (t.kod >= 51 && KODER[t.kod] ? KODER[t.kod].toLowerCase() : 'nederbörd') + ' från ' + String(t.tid.getHours()).padStart(2, '0');
  }

  // ---------- Kurvan för de närmaste tolv timmarna ----------
  // Ritas i verkliga pixlar så att texten alltid är lika stor. Göms när panelen är för låg.
  const MINHOJD_REM = 4.2;
  function ritaTimmar() {
    const el = $('vader-timmar');
    const tim = senaste ? (senaste.timmar || []).slice(0, 13).filter((t) => t.temp != null) : [];
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const w = el.clientWidth, h = el.clientHeight;
    if (tim.length < 4 || !w || h < MINHOJD_REM * rem) { el.innerHTML = ''; return; }
    const fs = 1.15 * rem, bas = h - fs * 1.35, topp = fs * 1.35;
    const kant = fs * 0.6;
    const x = (i) => kant + i * (w - 2 * kant) / (tim.length - 1);
    const temp = tim.map((t) => t.temp);
    const lo = Math.min.apply(null, temp), hi = Math.max.apply(null, temp);
    const spann = Math.max(hi - lo, 3);
    const botten = bas - Math.max(fs * 0.9, (bas - topp) * 0.35);
    const y = (t) => botten - (t - lo) / spann * (botten - topp);
    const maxMm = Math.max(1, Math.max.apply(null, tim.map((t) => t.mm)));
    const bw = Math.max(4, (w - 2 * kant) / (tim.length - 1) * 0.6);
    let s = '';
    tim.forEach((t, i) => {
      if (t.mm < 0.05) return;
      const hojd = Math.max(3, t.mm / maxMm * (bas - topp) * 0.45);
      const vx = Math.max(0, Math.min(w - bw, x(i) - bw / 2));
      s += `<rect class="t-regn" x="${vx.toFixed(1)}" y="${(bas - hojd).toFixed(1)}" width="${bw.toFixed(1)}" height="${hojd.toFixed(1)}"/>`;
    });
    s += `<line class="t-bas" x1="0" x2="${w}" y1="${bas.toFixed(1)}" y2="${bas.toFixed(1)}"/>`;
    s += `<polyline class="t-linje" points="${tim.map((t, i) => x(i).toFixed(1) + ',' + y(t.temp).toFixed(1)).join(' ')}"/>`;
    s += `<circle class="t-nu" cx="${x(0).toFixed(1)}" cy="${y(temp[0]).toFixed(1)}" r="${(rem * 0.36).toFixed(1)}"/>`;
    tim.forEach((t, i) => {
      if (i % 3) return;
      const ankare = i === 0 ? 'start' : i === tim.length - 1 ? 'end' : 'middle';
      const tx = (i === 0 ? 0 : i === tim.length - 1 ? w : x(i)).toFixed(1);
      s += `<text class="t-grad" text-anchor="${ankare}" x="${tx}" y="${(y(t.temp) - fs * 0.5).toFixed(1)}">${grad(t.temp)}</text>` +
        `<text class="t-tid" text-anchor="${ankare}" x="${tx}" y="${(h - fs * 0.15).toFixed(1)}">${String(t.tid.getHours()).padStart(2, '0')}</text>`;
    });
    el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="font-size:${fs.toFixed(1)}px" role="img" aria-label="Temperatur och nederbörd de närmaste tolv timmarna">${s}</svg>`;
  }
  function koppla() {
    // Panelen ändrar höjd när händelseraden eller musiken visas
    if ('ResizeObserver' in window) new ResizeObserver(ritaTimmar).observe($('vader-timmar'));
    else window.addEventListener('resize', ritaTimmar);
  }

  let senaste = null;
  function rita(v) {
    senaste = v;
    const n = v.nu;
    $('vader-temp').textContent = n.temp == null ? '–' : grad(n.temp);
    $('vader-text').textContent = beskriv(n.kod);
    const vind = n.vind == null ? '' : vindriktning(n.riktning) + ' ' + Math.round(n.vind) + ' m/s' + (n.byar ? ', byar ' + Math.round(n.byar) : '');
    $('vader-detalj').textContent = ['Känns som ' + grad(n.kanns), vind].filter(Boolean).join(' · ');
    const regn = n.nederbord > 0 ? null : nastaRegn(v.timmar);
    $('vader-detalj2').textContent = n.nederbord > 0 ? 'Nederbörd ' + tal(n.nederbord) + ' mm just nu' : 'Uppehåll just nu' + (regn ? ', ' + regn : '');
    $('vader-detalj2').classList.toggle('viktig', n.nederbord > 0 || !!regn);
    ritaTimmar();

    const alla = v.dagar.flatMap((d) => [d.lag, d.hog]);
    const lo = Math.min(...alla) - 1, hi = Math.max(...alla) + 1, span = Math.max(hi - lo, 1);
    $('prognos').innerHTML = v.dagar.map((d) => {
      const vd = d.datum.toLocaleDateString('sv-SE', { weekday: 'short' }).replace('.', '');
      const left = (d.lag - lo) / span * 100, w = Math.max((d.hog - d.lag) / span * 100, 2);
      return `<li><span class="dag">${vd}</span><span class="besk">${beskriv(d.kod)}</span>` +
        `<span class="lag">${grad(d.lag)}</span><span class="spann"><i style="left:${left.toFixed(1)}%;width:${w.toFixed(1)}%"></i></span>` +
        `<span class="hog">${grad(d.hog)}</span></li>`;
    }).join('');
    if (window.HallVaderVy) window.HallVaderVy.uppdatera(v);
  }

  return { hamta, tolka, rita, koppla, nastaRegn, beskriv, vindriktning, grad, tal, lokal, senast: () => senaste };
})();
