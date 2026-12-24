/* ==========================================================================
   Neon Hava — arayüz mantığı
   weather.js (window.NeonWeather) üzerine kuruludur.
   ========================================================================== */
(function () {
  'use strict';

  var W = window.NeonWeather;
  if (!W) return;

  var STORAGE_KEY = 'neon-weather:v1';
  var FORECAST_DAYS = 7;
  var SEARCH_DEBOUNCE = 280;
  var HOURLY_COUNT = 24;

  /* Hızlı şehirler — sabit koordinatlar (anında geçiş için yeniden geocode yapılmaz) */
  var PRESETS = [
    { id: 745044, name: 'İstanbul', admin1: 'İstanbul', country: 'Türkiye', countryCode: 'TR', latitude: 41.01384, longitude: 28.94966, timezone: 'Europe/Istanbul' },
    { id: 323786, name: 'Ankara', admin1: 'Ankara', country: 'Türkiye', countryCode: 'TR', latitude: 39.91987, longitude: 32.85427, timezone: 'Europe/Istanbul' },
    { id: 311046, name: 'İzmir', admin1: 'İzmir', country: 'Türkiye', countryCode: 'TR', latitude: 38.41273, longitude: 27.13838, timezone: 'Europe/Istanbul' },
    { id: 750269, name: 'Bursa', admin1: 'Bursa', country: 'Türkiye', countryCode: 'TR', latitude: 40.19559, longitude: 29.06013, timezone: 'Europe/Istanbul' },
    { id: 323777, name: 'Antalya', admin1: 'Antalya', country: 'Türkiye', countryCode: 'TR', latitude: 36.90812, longitude: 30.69556, timezone: 'Europe/Istanbul' },
    { id: 738648, name: 'Trabzon', admin1: 'Trabzon', country: 'Türkiye', countryCode: 'TR', latitude: 41.00202, longitude: 39.71676, timezone: 'Europe/Istanbul' }
  ];

  /* ------------------------------ SVG ikonları ------------------------------ */

  var CLOUD = 'M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z';
  var CLOUD_UP = '<g transform="translate(1.1,-2.3) scale(0.9)"><path class="wi-cloud" d="' + CLOUD + '"/></g>';
  var MOON = '<path class="wi-moon" d="M20.6 14.3A8.8 8.8 0 0 1 9.7 3.4 8.8 8.8 0 1 0 20.6 14.3Z"/>';
  var CLOUD_LOW = '<g transform="translate(0.5,2.6) scale(0.84)"><path class="wi-cloud" d="' + CLOUD + '"/></g>';

  var ICON_PARTS = {
    sun: '<circle class="wi-sun" cx="12" cy="12" r="4.2"/><path class="wi-sun wi-stroke" d="M12 2.6v2.2M12 19.2v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    moon: MOON + '<path class="wi-star" d="M16.8 3.2v2.2M15.7 4.3h2.2M20.3 7.8v1.5M19.55 8.55h1.5"/>',
    cloud: '<path class="wi-cloud" d="' + CLOUD + '"/>',
    'partly-day': '<circle class="wi-sun" cx="17" cy="7" r="2.7"/><path class="wi-sun wi-stroke" d="M17 1.7v1.4M21.4 7h1.4M20.3 3.6l1-1M22.3 10.3l-1-1"/>' + CLOUD_LOW,
    'partly-night': '<g transform="translate(11,-1.2) scale(0.5)">' + MOON + '</g>' + CLOUD_LOW,
    fog: CLOUD_UP + '<path class="wi-fog" d="M4 19h9.5M16 19h4M7 22h10"/>',
    drizzle: CLOUD_UP + '<path class="wi-drop" d="M8.2 17.9v1.5M12 17.9v1.5M15.8 17.9v1.5"/>',
    rain: CLOUD_UP + '<path class="wi-drop" d="M8.6 17.6l-1.2 3M13 17.6l-1.2 3M17.4 17.6l-1.2 3"/>',
    sleet: CLOUD_UP + '<path class="wi-drop" d="M9 17.6l-1.1 2.9"/><path class="wi-snow" d="M15.2 17.8v3M13.7 19.3h3"/>',
    snow: CLOUD_UP + '<path class="wi-snow wi-thin" d="M8 17.8v3.2M6.4 19.4h3.2M12.4 18.4v3.2M10.8 20h3.2M16.8 17.8v3.2M15.2 19.4h3.2"/>',
    storm: CLOUD_UP + '<path class="wi-bolt" d="M13.4 15.6l-2.8 4.3h2.7l-1.3 4.1 4.7-5.5h-2.8l1.5-2.9Z"/>'
  };

  var DROP_SVG = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M6 1s5 6 5 9.2A5 5 0 0 1 1 10.2C1 7 6 1 6 1Z" fill="currentColor"/></svg>';

  function weatherIcon(key, variant) {
    var parts = ICON_PARTS[key] || ICON_PARTS.cloud;
    var cls = 'wi' + (variant ? ' wi--' + variant : '');
    return '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + parts + '</svg>';
  }

  /* ------------------------------ Kısayollar ------------------------------ */

  function $(id) { return document.getElementById(id); }

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function debounce(fn, ms) {
    var timer = 0;
    return function () {
      var args = arguments;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () { fn.apply(null, args); }, ms);
    };
  }

  var els = {
    hero: $('hero'),
    heroBody: $('hero-body'),
    placeName: $('place-name'),
    placeRegion: $('place-region'),
    nowDate: $('now-date'),
    nowCond: $('now-cond'),
    nowFeels: $('now-feels'),
    nowIcon: $('now-icon'),
    nowTemp: $('now-temp'),
    nowUpdated: $('now-updated'),
    chips: $('preset-chips'),
    tileMax: $('tile-max'),
    tileMin: $('tile-min'),
    tileHumidity: $('tile-humidity'),
    tileWind: $('tile-wind'),
    tilePrecip: $('tile-precip'),
    tilePressure: $('tile-pressure'),
    tileUv: $('tile-uv'),
    tileSun: $('tile-sun'),
    errorPanel: $('error-panel'),
    errorText: $('error-text'),
    retryBtn: $('retry-btn'),
    skeleton: $('skeleton'),
    content: $('content'),
    hourlyList: $('hourly-list'),
    hourlyPrev: $('hourly-prev'),
    hourlyNext: $('hourly-next'),
    dailyList: $('daily-list'),
    dailyNote: $('daily-note'),
    loadbar: $('loadbar'),
    netBanner: $('net-banner'),
    unitToggle: $('unit-toggle'),
    search: $('search'),
    searchSpinner: $('search-spinner'),
    suggestions: $('suggestions'),
    suggestionList: $('suggestion-list'),
    suggestionStatus: $('suggestion-status'),
    geoBtn: $('geo-btn'),
    refreshBtn: $('refresh-btn'),
    toastStack: $('toast-stack')
  };

  var state = {
    place: PRESETS[0],
    unit: 'metric',
    data: null,
    status: 'idle',        // idle | loading | ready | error
    error: null,
    updatedAt: null,
    searches: { seq: 0, timer: 0, controller: null, items: [], active: -1, open: false, loading: false }
  };

  var forecastSeq = 0;
  var forecastController = null;

  /* ------------------------------ Tercihler ------------------------------ */

  function readPrefs() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      var place = W.normalizePlace(parsed.place);
      if (!place) return null;
      return { place: place, unit: parsed.unit === 'imperial' ? 'imperial' : 'metric' };
    } catch (err) {
      return null;
    }
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ place: state.place, unit: state.unit }));
    } catch (err) { /* depolama kapalı olabilir */ }
  }

  /* ------------------------------ Bildirimler ------------------------------ */

  function toast(message, variant) {
    var kind = variant === 'success' ? 'success' : variant === 'error' ? 'error' : 'info';
    var node = document.createElement('div');
    node.className = 'toast toast--' + kind;
    node.setAttribute('role', kind === 'error' ? 'alert' : 'status');

    var icon = document.createElement('span');
    icon.className = 'toast__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = kind === 'success' ? '✓' : kind === 'error' ? '!' : 'i';

    var msg = document.createElement('span');
    msg.className = 'toast__msg';
    msg.textContent = message;

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast__close';
    close.setAttribute('aria-label', 'Bildirimi kapat');
    close.innerHTML = '&times;';

    var timer = null;
    var leaving = false;
    function dismiss() {
      if (leaving) return;
      leaving = true;
      if (timer) window.clearTimeout(timer);
      node.classList.add('is-leaving');
      window.setTimeout(function () {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, 230);
    }
    function arm(ms) {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(dismiss, ms);
    }

    close.addEventListener('click', dismiss);
    node.addEventListener('mouseenter', function () { if (timer) window.clearTimeout(timer); });
    node.addEventListener('mouseleave', function () { if (!leaving) arm(2000); });

    node.appendChild(icon);
    node.appendChild(msg);
    node.appendChild(close);

    while (els.toastStack.children.length >= 3) {
      els.toastStack.removeChild(els.toastStack.firstElementChild);
    }
    els.toastStack.appendChild(node);
    arm(kind === 'error' ? 6000 : 3600);
  }

  /* ------------------------------ Yardımcılar ------------------------------ */

  function uvLabel(value) {
    if (value < 3) return 'Düşük';
    if (value < 6) return 'Orta';
    if (value < 8) return 'Yüksek';
    if (value < 11) return 'Çok yüksek';
    return 'Aşırı';
  }

  function uvText(value) {
    return value.toFixed(1).replace('.', ',');
  }

  function setChipsDisabled(disabled) {
    Array.prototype.forEach.call(els.chips.children, function (chip) { chip.disabled = !!disabled; });
  }

  function syncUnitButtons() {
    Array.prototype.forEach.call(els.unitToggle.querySelectorAll('button[data-unit]'), function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-unit') === state.unit ? 'true' : 'false');
    });
  }

  function buildChips() {
    els.chips.innerHTML = '';
    PRESETS.forEach(function (preset, index) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.setAttribute('data-index', String(index));
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = preset.name;
      els.chips.appendChild(btn);
    });
  }

  function setBusy(busy) {
    els.loadbar.classList.toggle('is-active', busy);
    els.refreshBtn.classList.toggle('is-spinning', busy);
    els.refreshBtn.disabled = busy;
    els.content.classList.toggle('is-loading', busy && !!state.data);
    els.heroBody.classList.toggle('is-loading', busy && !!state.data);
    if (busy) setChipsDisabled(true);
  }

  /* ------------------------------ Render ------------------------------ */

  function renderPlaceHeader() {
    var place = state.place;
    els.placeName.textContent = place.name;
    var parts = [];
    if (place.admin1 && place.admin1 !== place.name) parts.push(place.admin1);
    if (place.country) parts.push(place.country);
    if (!parts.length && place.countryCode) parts.push(place.countryCode);
    els.placeRegion.textContent = parts.join(', ') || 'Konum';
    Array.prototype.forEach.call(els.chips.children, function (chip) {
      var preset = PRESETS[Number(chip.getAttribute('data-index'))];
      chip.setAttribute('aria-pressed', preset && W.samePlace(preset, place) ? 'true' : 'false');
    });
  }

  function renderVisibility() {
    var hasData = !!state.data;
    var loadingFirst = !hasData && state.status !== 'error';
    els.skeleton.hidden = !loadingFirst;
    els.content.hidden = !hasData;
    els.errorPanel.hidden = !(state.status === 'error' && !hasData);
    if (!hasData) {
      document.body.dataset.theme = 'cloudy';
      els.hero.dataset.theme = 'cloudy';
    }
    if (state.error) els.errorText.textContent = state.error;
  }

  function renderNoData() {
    var failed = state.status === 'error';
    els.nowIcon.innerHTML = failed ? weatherIcon('cloud') : '<span class="spinner spinner--lg"></span>';
    els.nowTemp.textContent = '—';
    els.nowDate.textContent = failed ? '—' : 'Yükleniyor…';
    els.nowCond.textContent = failed ? 'Veri alınamadı' : 'Hava durumu alınıyor';
    els.nowFeels.textContent = failed ? 'Bağlantını kontrol edip tekrar dene.' : 'Open-Meteo verileri getiriliyor…';
    els.nowUpdated.textContent = 'Yerel saat —';
    ['tileMax', 'tileMin', 'tileHumidity', 'tileWind', 'tilePrecip', 'tilePressure', 'tileUv', 'tileSun'].forEach(function (key) {
      els[key].textContent = '—';
    });
    setChipsDisabled(state.status === 'loading');
  }

  function renderWeather() {
    var data = state.data;
    var unit = state.unit;
    var now = data.current;
    var info = W.describeWeather(now.code);
    var theme = W.themeFor(now.code, now.isDay);
    document.body.dataset.theme = theme;
    els.hero.dataset.theme = theme;

    els.nowIcon.innerHTML = weatherIcon(W.iconKeyFor(info.icon, now.isDay));
    els.nowTemp.textContent = String(Math.round(W.convertTemp(now.temp, unit)));
    els.nowCond.textContent = info.label;
    els.nowFeels.textContent = 'Hissedilen ' + W.formatTemp(now.apparent, unit);
    var today = data.daily[0];
    els.nowDate.textContent = W.formatDateLong(today.date) || '—';
    var clock = W.formatClock(now.time);
    els.nowUpdated.textContent = clock ? 'Yerel saat ' + clock : 'Az önce güncellendi';

    els.tileMax.textContent = W.formatTemp(today.max, unit);
    els.tileMin.textContent = W.formatTemp(today.min, unit);
    els.tileHumidity.textContent = now.humidity === null ? '—' : W.formatPercent(now.humidity);
    els.tileWind.textContent = W.formatWind(now.wind, unit);
    els.tilePrecip.textContent = W.formatPercent(today.precipProb);
    els.tilePressure.textContent = now.pressure === null ? '—' : Math.round(now.pressure) + ' hPa';
    els.tileUv.innerHTML = now.uvMax === null ? '—' : esc(uvText(now.uvMax)) + '<small>' + esc(uvLabel(now.uvMax)) + '</small>';
    els.tileSun.textContent = (W.formatClock(now.sunrise) || '—') + ' · ' + (W.formatClock(now.sunset) || '—');

    setChipsDisabled(false);
  }

  function renderHourly() {
    var data = state.data;
    var unit = state.unit;
    var list = W.hourlyFromNow(data.hourly, data.current.time, HOURLY_COUNT);
    if (!list.length) list = data.hourly.slice(0, HOURLY_COUNT);
    var currentKey = String(data.current.time).slice(0, 13);

    els.hourlyList.innerHTML = list.map(function (hour, index) {
      var info = W.describeWeather(hour.code);
      var iconKey = W.iconKeyFor(info.icon, hour.isDay);
      var isNow = index === 0 && String(hour.time).slice(0, 13) === currentKey;
      var timeLabel = isNow ? 'Şimdi' : W.formatHour(hour.time);
      var tempText = W.formatTemp(hour.temp, unit);
      var hasPrecip = hour.precipProb >= 10;
      var precip = hasPrecip
        ? '<span class="hour__precip">' + DROP_SVG + esc(W.formatPercent(hour.precipProb)) + '</span>'
        : '<span class="hour__precip hour__precip--none" aria-hidden="true">—</span>';
      var aria = timeLabel + ', ' + info.label + ', ' + tempText + (hasPrecip ? ', yağış ihtimali ' + W.formatPercent(hour.precipProb) : '');
      return '<li class="hour' + (isNow ? ' hour--now' : '') + '" aria-label="' + esc(aria) + '">' +
        '<span class="hour__time" aria-hidden="true">' + esc(timeLabel) + '</span>' +
        '<span class="hour__icon" aria-hidden="true">' + weatherIcon(iconKey) + '</span>' +
        '<span class="hour__temp" aria-hidden="true">' + esc(tempText) + '</span>' +
        (hasPrecip ? '<span aria-hidden="true" class="hour__precip">' + DROP_SVG + esc(W.formatPercent(hour.precipProb)) + '</span>' : precip) +
        '</li>';
    }).join('');

    els.hourlyList.scrollLeft = 0;
    updateHourlyButtons();
  }

  function renderDaily() {
    var data = state.data;
    var unit = state.unit;
    var todayStr = data.daily[0].date;
    var weekMin = Math.min.apply(null, data.daily.map(function (d) { return d.min; }));
    var weekMax = Math.max.apply(null, data.daily.map(function (d) { return d.max; }));
    els.dailyNote.textContent = 'En düşük ' + W.formatTemp(weekMin, unit) + ' · En yüksek ' + W.formatTemp(weekMax, unit);

    els.dailyList.innerHTML = data.daily.map(function (day, index) {
      var info = W.describeWeather(day.code);
      var label = W.dayLabel(day.date, todayStr) || W.DAY_NAMES[index % 7];
      var short = W.formatDayShort(day.date);
      var range = W.tempRangePercent(day.min, day.max, weekMin, weekMax);
      var minText = W.formatTemp(day.min, unit);
      var maxText = W.formatTemp(day.max, unit);
      var hasPrecip = day.precipProb >= 10;
      var precip = hasPrecip
        ? '<span class="day__precip" aria-hidden="true">' + DROP_SVG + '<span>' + esc(W.formatPercent(day.precipProb)) + '</span></span>'
        : '<span class="day__precip day__precip--none" aria-hidden="true">—</span>';
      var aria = label + ', ' + short + ', ' + info.label + ', en düşük ' + minText + ', en yüksek ' + maxText +
        (hasPrecip ? ', yağış ihtimali ' + W.formatPercent(day.precipProb) : '');
      return '<li class="day' + (index === 0 ? ' day--today' : '') + '" aria-label="' + esc(aria) + '">' +
        '<span class="day__when" aria-hidden="true"><span class="day__name">' + esc(label) + '</span><span class="day__date">' + esc(short) + '</span></span>' +
        '<span class="day__icon" aria-hidden="true">' + weatherIcon(W.iconKeyFor(info.icon, true)) + '</span>' +
        precip +
        '<span class="day__min" aria-hidden="true">' + esc(minText) + '</span>' +
        '<span class="range" aria-hidden="true"><span class="range__fill" style="left:' + range.left + '%;width:' + range.width + '%"></span></span>' +
        '<span class="day__max" aria-hidden="true">' + esc(maxText) + '</span>' +
        '</li>';
    }).join('');
  }

  function renderAll() {
    renderPlaceHeader();
    renderVisibility();
    if (state.data) {
      renderWeather();
      renderHourly();
      renderDaily();
    } else {
      renderNoData();
    }
    syncUnitButtons();
    els.retryBtn.disabled = state.status === 'loading';
  }

  function updateHourlyButtons() {
    var el = els.hourlyList;
    var max = el.scrollWidth - el.clientWidth;
    els.hourlyPrev.disabled = el.scrollLeft <= 2;
    els.hourlyNext.disabled = el.scrollLeft >= max - 2;
  }

  function scrollHourly(direction) {
    var el = els.hourlyList;
    var amount = Math.max(180, Math.round(el.clientWidth * 0.6));
    if (typeof el.scrollBy === 'function') {
      el.scrollBy({ left: direction * amount, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } else {
      el.scrollLeft += direction * amount;
    }
  }

  /* ------------------------------ Hava durumu isteği ------------------------------ */

  function friendlyError(err) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return 'İnternet bağlantısı yok gibi görünüyor. Bağlantını kontrol edip tekrar dene.';
    }
    var message = err && err.message ? String(err.message) : '';
    if (message.indexOf('HTTP 429') === 0) {
      return 'Open-Meteo şu an çok yoğun. Birkaç saniye sonra tekrar dene.';
    }
    if (message.indexOf('Beklenmeyen') === 0) {
      return 'Hava durumu servisi beklenmedik bir yanıt döndürdü. Tekrar dene.';
    }
    return 'Hava durumu servisine ulaşılamadı. Bağlantını kontrol edip tekrar dene.';
  }

  function fetchForecast(options) {
    var opts = options || {};
    if (forecastController) { try { forecastController.abort(); } catch (err) { /* yoksay */ } }
    forecastController = typeof AbortController === 'function' ? new AbortController() : null;
    var signal = forecastController ? forecastController.signal : undefined;
    var seq = ++forecastSeq;
    var requestedPlace = opts.place || state.place;
    var previousPlace = state.place;
    var hadData = !!state.data;
    var url;

    try {
      url = W.buildForecastURL({ latitude: requestedPlace.latitude, longitude: requestedPlace.longitude, days: FORECAST_DAYS });
    } catch (err) {
      state.status = 'error';
      state.error = 'Bu konum için hava durumu alınamadı. Başka bir şehir dene.';
      renderAll();
      return;
    }

    state.place = requestedPlace;
    state.status = 'loading';
    state.error = null;
    setBusy(true);
    if (hadData) {
      renderPlaceHeader();
      els.retryBtn.disabled = true;
    } else {
      renderAll();
    }

    fetch(url, { signal: signal })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (raw) {
        if (seq !== forecastSeq) return;
        var data = W.normalizeForecast(raw);
        if (!data) throw new Error('Beklenmeyen veri biçimi');
        state.data = data;
        state.status = 'ready';
        state.error = null;
        state.updatedAt = Date.now();
        savePrefs();
        setBusy(false);
        renderAll();
      })
      .catch(function (err) {
        if (seq !== forecastSeq) return;
        if (err && err.name === 'AbortError') return;
        var message = friendlyError(err);
        if (hadData) {
          state.place = previousPlace;
          state.status = 'ready';
          state.error = null;
          setBusy(false);
          renderAll();
          toast(message, 'error');
        } else {
          state.status = 'error';
          state.error = message;
          setBusy(false);
          renderAll();
        }
      });
  }

  /* ------------------------------ Şehir seçimi ------------------------------ */

  function selectPlace(place, options) {
    var opts = options || {};
    var normalized = W.normalizePlace(place);
    if (!normalized) return;
    var alreadyLoaded = !!(state.data && state.status === 'ready' && W.samePlace(normalized, state.place));
    // Aynı şehir zaten yüklüyse yeniden istek atmadan sadece başlığı eşitle.
    // Yeni şehir istenirken `state.place` yalnızca istek başarıya ulaşınca değişir;
    // istek başarısız olursa eski şehir ve eski veriler tutarlı kalır.
    if (alreadyLoaded && !opts.force) {
      state.place = normalized;
      savePrefs();
      renderPlaceHeader();
      return;
    }
    fetchForecast({ place: normalized });
  }

  /* ------------------------------ Birim ------------------------------ */

  function setUnit(unit) {
    var next = unit === 'imperial' ? 'imperial' : 'metric';
    if (next === state.unit) return;
    state.unit = next;
    savePrefs();
    renderAll();
  }

  /* ------------------------------ Şehir arama ------------------------------ */

  function closeSuggestions() {
    var s = state.searches;
    s.open = false;
    s.items = [];
    s.active = -1;
    els.suggestions.hidden = true;
    els.search.setAttribute('aria-expanded', 'false');
    els.search.removeAttribute('aria-activedescendant');
    els.suggestionList.innerHTML = '';
    els.suggestionStatus.hidden = true;
  }

  function renderSuggestions() {
    var s = state.searches;
    els.suggestionList.innerHTML = s.items.map(function (place, index) {
      var metaParts = [];
      if (place.admin1 && place.admin1 !== place.name) metaParts.push(place.admin1);
      if (place.country) metaParts.push(place.country);
      var meta = metaParts.join(', ') || 'Bilinmeyen konum';
      var active = index === s.active;
      return '<li role="option" id="sug-' + index + '" data-index="' + index + '" aria-selected="' + (active ? 'true' : 'false') + '"' + (active ? ' class="is-active"' : '') + '>' +
        '<span><span class="sug__name">' + esc(place.name) + '</span><span class="sug__meta">' + esc(meta) + '</span></span>' +
        (place.countryCode ? '<span class="sug__code">' + esc(place.countryCode.toUpperCase()) + '</span>' : '') +
        '</li>';
    }).join('');
  }

  function setActiveSuggestion(index) {
    var s = state.searches;
    if (!s.items.length) return;
    s.active = (index + s.items.length) % s.items.length;
    Array.prototype.forEach.call(els.suggestionList.children, function (li, i) {
      var active = i === s.active;
      li.classList.toggle('is-active', active);
      li.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) {
        els.search.setAttribute('aria-activedescendant', li.id);
        if (typeof li.scrollIntoView === 'function') {
          try { li.scrollIntoView({ block: 'nearest' }); } catch (err) { /* yoksay */ }
        }
      }
    });
  }

  function openSuggestions() {
    state.searches.open = true;
    els.suggestions.hidden = false;
    els.search.setAttribute('aria-expanded', 'true');
  }

  function showSearchStatus(message) {
    var s = state.searches;
    s.items = [];
    s.active = -1;
    els.suggestionList.innerHTML = '';
    els.search.removeAttribute('aria-activedescendant');
    els.suggestionStatus.textContent = message;
    els.suggestionStatus.hidden = false;
    openSuggestions();
  }

  function runSearch(query) {
    var s = state.searches;
    var trimmed = query.trim();
    if (trimmed.length < 2) { closeSuggestions(); return; }
    if (s.controller) { try { s.controller.abort(); } catch (err) { /* yoksay */ } }
    s.controller = typeof AbortController === 'function' ? new AbortController() : null;
    var signal = s.controller ? s.controller.signal : undefined;
    var seq = ++s.seq;
    s.loading = true;
    els.searchSpinner.hidden = false;
    showSearchStatus('Aranıyor…');

    fetch(W.buildGeocodeURL(trimmed, 6, 'tr'), { signal: signal })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (payload) {
        if (seq !== s.seq) return;
        s.loading = false;
        els.searchSpinner.hidden = true;
        var results = payload && Array.isArray(payload.results) ? payload.results : [];
        var places = results.map(W.normalizePlace).filter(Boolean);
        if (!places.length) {
          showSearchStatus('Sonuç bulunamadı. Farklı bir yazım dene.');
          return;
        }
        s.items = places;
        s.active = -1;
        els.suggestionStatus.hidden = true;
        renderSuggestions();
        openSuggestions();
      })
      .catch(function (err) {
        if (seq !== s.seq || (err && err.name === 'AbortError')) return;
        s.loading = false;
        els.searchSpinner.hidden = true;
        showSearchStatus('Arama yapılamadı. Bağlantını kontrol et.');
      });
  }

  function chooseSuggestion(index) {
    var s = state.searches;
    var place = s.items[index];
    if (!place) return;
    closeSuggestions();
    els.search.value = '';
    if (typeof els.search.blur === 'function') els.search.blur();
    selectPlace(place);
  }

  /* ------------------------------ Konumum ------------------------------ */

  function stopGeoLoading() {
    els.geoBtn.classList.remove('is-loading');
    els.geoBtn.disabled = false;
  }

  function reverseGeocode(latitude, longitude) {
    var fallback = {
      name: 'Konumum', admin1: '', country: '', countryCode: '',
      latitude: latitude, longitude: longitude, timezone: ''
    };
    if (typeof fetch !== 'function' || typeof AbortController !== 'function') return Promise.resolve(fallback);
    var controller = new AbortController();
    var timer = window.setTimeout(function () { controller.abort(); }, 4000);
    var url = 'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + encodeURIComponent(latitude) +
      '&longitude=' + encodeURIComponent(longitude) + '&localityLanguage=tr';
    return fetch(url, { signal: controller.signal })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        window.clearTimeout(timer);
        var city = data && (data.city || data.locality || data.principalSubdivision);
        if (!city) return fallback;
        return {
          name: String(city),
          admin1: String(data.principalSubdivision || ''),
          country: String(data.countryName || ''),
          countryCode: String(data.countryCode || ''),
          latitude: latitude,
          longitude: longitude,
          timezone: ''
        };
      })
      .catch(function () {
        window.clearTimeout(timer);
        return fallback;
      });
  }

  function useMyLocation() {
    if (els.geoBtn.classList.contains('is-loading')) return;
    if (!navigator.geolocation) {
      toast('Tarayıcın konum özelliğini desteklemiyor. Şehir aramasını kullanabilirsin.', 'error');
      return;
    }
    if (window.isSecureContext === false) {
      toast('Konum özelliği yalnızca HTTPS üzerinden çalışır. Canlı sitede (GitHub Pages) kullanabilirsin.', 'error');
      return;
    }
    els.geoBtn.classList.add('is-loading');
    els.geoBtn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      function (position) {
        var lat = Number(position.coords.latitude.toFixed(4));
        var lon = Number(position.coords.longitude.toFixed(4));
        reverseGeocode(lat, lon).then(function (place) {
          stopGeoLoading();
          selectPlace(place, { force: true });
        });
      },
      function (error) {
        stopGeoLoading();
        var messages = {
          1: 'Konum izni verilmedi. Tarayıcı adres çubuğundan izin verebilir ya da şehir aramasını kullanabilirsin.',
          2: 'Konum bilgisi alınamadı. Şehir aramasını kullanabilirsin.',
          3: 'Konum isteği zaman aşımına uğradı. Tekrar deneyebilirsin.'
        };
        toast(messages[error && error.code] || 'Konum alınamadı. Şehir aramasını kullanabilirsin.', 'error');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  /* ------------------------------ Ağ durumu ------------------------------ */

  function updateNetwork() {
    els.netBanner.hidden = navigator.onLine !== false;
  }

  /* ------------------------------ Olaylar ------------------------------ */

  function initEvents() {
    els.unitToggle.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button[data-unit]') : null;
      if (btn) setUnit(btn.getAttribute('data-unit'));
    });

    els.chips.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button[data-index]') : null;
      if (!btn || btn.disabled) return;
      var preset = PRESETS[Number(btn.getAttribute('data-index'))];
      if (preset) selectPlace(preset);
    });

    els.geoBtn.addEventListener('click', useMyLocation);
    els.refreshBtn.addEventListener('click', function () { fetchForecast(); });
    els.retryBtn.addEventListener('click', function () { fetchForecast(); });

    els.hourlyPrev.addEventListener('click', function () { scrollHourly(-1); });
    els.hourlyNext.addEventListener('click', function () { scrollHourly(1); });
    els.hourlyList.addEventListener('scroll', updateHourlyButtons, { passive: true });
    window.addEventListener('resize', debounce(updateHourlyButtons, 120));

    // Arama kutusu
    els.search.addEventListener('input', function () {
      var value = els.search.value;
      window.clearTimeout(state.searches.timer);
      if (value.trim().length < 2) {
        state.searches.seq++;
        if (state.searches.controller) { try { state.searches.controller.abort(); } catch (err) { /* yoksay */ } }
        state.searches.loading = false;
        els.searchSpinner.hidden = true;
        closeSuggestions();
        return;
      }
      state.searches.timer = window.setTimeout(function () { runSearch(value); }, SEARCH_DEBOUNCE);
    });

    els.search.addEventListener('keydown', function (event) {
      var s = state.searches;
      if (event.key === 'ArrowDown') {
        if (!s.open || !s.items.length) {
          if (els.search.value.trim().length >= 2) {
            window.clearTimeout(s.timer);
            runSearch(els.search.value);
          }
          event.preventDefault();
          return;
        }
        event.preventDefault();
        setActiveSuggestion(s.active + 1);
      } else if (event.key === 'ArrowUp') {
        if (!s.open || !s.items.length) return;
        event.preventDefault();
        setActiveSuggestion(s.active - 1);
      } else if (event.key === 'Enter') {
        if (!s.open || !s.items.length) return;
        event.preventDefault();
        chooseSuggestion(s.active >= 0 ? s.active : 0);
      } else if (event.key === 'Escape') {
        if (s.open) {
          event.preventDefault();
          closeSuggestions();
        }
      }
    });

    els.search.addEventListener('blur', function () {
      window.setTimeout(function () {
        if (document.activeElement !== els.search) closeSuggestions();
      }, 120);
    });

    els.suggestionList.addEventListener('mousedown', function (event) { event.preventDefault(); });
    els.suggestionList.addEventListener('click', function (event) {
      var li = event.target.closest ? event.target.closest('li[role="option"]') : null;
      if (!li) return;
      chooseSuggestion(Number(li.getAttribute('data-index')));
    });

    // Ağ
    window.addEventListener('online', function () {
      updateNetwork();
      if (state.status === 'error' || (!state.data && state.status === 'ready')) fetchForecast();
    });
    window.addEventListener('offline', updateNetwork);

    // Diğer sekmelerle senkron
    window.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY) return;
      var prefs = readPrefs();
      if (!prefs) return;
      var unitChanged = prefs.unit !== state.unit;
      var placeChanged = !W.samePlace(prefs.place, state.place);
      state.unit = prefs.unit;
      if (placeChanged) {
        selectPlace(prefs.place);
      } else if (unitChanged) {
        renderAll();
      }
    });
  }

  /* ------------------------------ Başlat ------------------------------ */

  function init() {
    buildChips();
    var prefs = readPrefs();
    if (prefs) {
      state.place = prefs.place;
      state.unit = prefs.unit;
    }
    state.searches = { seq: 0, timer: 0, controller: null, items: [], active: -1, open: false, loading: false };
    initEvents();
    updateNetwork();
    renderAll();
    fetchForecast();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
