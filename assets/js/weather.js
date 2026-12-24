/* ==========================================================================
   Neon Weather — hava durumu çekirdeği
   UMD · bağımlılık yok · Open-Meteo (API anahtarı gerekmez)
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NeonWeather = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var GEOCODE_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
  var FORECAST_BASE = 'https://api.open-meteo.com/v1/forecast';

  var DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var MONTH_NAMES = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  /* WMO hava durumu kodu → Türkçe etiket, ikon anahtarı, grup */
  var WMO_CODES = {
    0: { label: 'Açık', icon: 'clear', group: 'clear' },
    1: { label: 'Az bulutlu', icon: 'partly', group: 'cloud' },
    2: { label: 'Parçalı bulutlu', icon: 'partly', group: 'cloud' },
    3: { label: 'Kapalı', icon: 'cloud', group: 'cloud' },
    45: { label: 'Sisli', icon: 'fog', group: 'fog' },
    48: { label: 'Kırağılı sis', icon: 'fog', group: 'fog' },
    51: { label: 'Hafif çisenti', icon: 'drizzle', group: 'drizzle' },
    53: { label: 'Çisenti', icon: 'drizzle', group: 'drizzle' },
    55: { label: 'Yoğun çisenti', icon: 'drizzle', group: 'drizzle' },
    56: { label: 'Hafif dondurucu çisenti', icon: 'sleet', group: 'drizzle' },
    57: { label: 'Dondurucu çisenti', icon: 'sleet', group: 'drizzle' },
    61: { label: 'Hafif yağmurlu', icon: 'rain', group: 'rain' },
    63: { label: 'Yağmurlu', icon: 'rain', group: 'rain' },
    65: { label: 'Şiddetli yağmurlu', icon: 'rain', group: 'rain' },
    66: { label: 'Hafif dondurucu yağmur', icon: 'sleet', group: 'rain' },
    67: { label: 'Dondurucu yağmur', icon: 'sleet', group: 'rain' },
    71: { label: 'Hafif kar', icon: 'snow', group: 'snow' },
    73: { label: 'Kar yağışlı', icon: 'snow', group: 'snow' },
    75: { label: 'Yoğun kar', icon: 'snow', group: 'snow' },
    77: { label: 'Kar taneleri', icon: 'snow', group: 'snow' },
    80: { label: 'Hafif sağanak', icon: 'rain', group: 'rain' },
    81: { label: 'Sağanak yağışlı', icon: 'rain', group: 'rain' },
    82: { label: 'Şiddetli sağanak', icon: 'rain', group: 'rain' },
    85: { label: 'Hafif kar sağanağı', icon: 'snow', group: 'snow' },
    86: { label: 'Yoğun kar sağanağı', icon: 'snow', group: 'snow' },
    95: { label: 'Gökgürültülü fırtına', icon: 'storm', group: 'storm' },
    96: { label: 'Dolulu fırtına', icon: 'storm', group: 'storm' },
    99: { label: 'Şiddetli dolulu fırtına', icon: 'storm', group: 'storm' }
  };

  var UNKNOWN_WEATHER = { label: 'Bilinmeyen hava durumu', icon: 'cloud', group: 'cloud' };

  function describeWeather(code) {
    var key = Number(code);
    if (Object.prototype.hasOwnProperty.call(WMO_CODES, key)) {
      var entry = WMO_CODES[key];
      return { label: entry.label, icon: entry.icon, group: entry.group };
    }
    return { label: UNKNOWN_WEATHER.label, icon: UNKNOWN_WEATHER.icon, group: UNKNOWN_WEATHER.group };
  }

  /** Gündüz/gece durumuna göre ikon anahtarını seçer. */
  function iconKeyFor(baseIcon, isDay) {
    var day = isDay !== false && isDay !== 0;
    if (baseIcon === 'clear') return day ? 'sun' : 'moon';
    if (baseIcon === 'partly') return day ? 'partly-day' : 'partly-night';
    return baseIcon;
  }

  /** Arka plan teması: clear-day, clear-night, cloudy, rain, snow, storm, fog */
  function themeFor(code, isDay) {
    var info = describeWeather(code);
    var day = isDay !== false && isDay !== 0;
    if (info.group === 'clear') return day ? 'clear-day' : 'clear-night';
    if (info.group === 'cloud') return 'cloudy';
    if (info.group === 'drizzle' || info.group === 'rain') return 'rain';
    if (info.group === 'snow') return 'snow';
    if (info.group === 'storm') return 'storm';
    return 'fog';
  }

  /* ------------------------------ Sıcaklık ------------------------------ */

  function round1(value) {
    return Math.round(value * 10) / 10;
  }

  function celsiusToFahrenheit(c) {
    return (Number(c) * 9) / 5 + 32;
  }

  function fahrenheitToCelsius(f) {
    return ((Number(f) - 32) * 5) / 9;
  }

  /** Celsius değerini seçili birime çevirir; sayıyı yuvarlamaz. */
  function convertTemp(celsius, unit) {
    var value = Number(celsius);
    if (!Number.isFinite(value)) return NaN;
    return unit === 'imperial' ? celsiusToFahrenheit(value) : value;
  }

  /** "14°" gibi tam sayı derece metni. */
  function formatTemp(celsius, unit) {
    var value = convertTemp(celsius, unit);
    if (!Number.isFinite(value)) return '—';
    return Math.round(value) + '°';
  }

  function convertWind(kmh, unit) {
    var value = Number(kmh);
    if (!Number.isFinite(value)) return NaN;
    return unit === 'imperial' ? value * 0.621371 : value;
  }

  function formatWind(kmh, unit) {
    var value = convertWind(kmh, unit);
    if (!Number.isFinite(value)) return '—';
    return Math.round(value) + (unit === 'imperial' ? ' mil/sa' : ' km/sa');
  }

  function formatPrecip(mm) {
    var value = Number(mm);
    if (!Number.isFinite(value) || value < 0) return '0 mm';
    var rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
    return String(rounded).replace('.', ',') + ' mm';
  }

  function formatPercent(value) {
    var number = Number(value);
    if (!Number.isFinite(number)) number = 0;
    return '%' + Math.round(Math.max(0, Math.min(100, number)));
  }

  /* ------------------------------- Tarih -------------------------------- */

  function parseDateParts(dateStr) {
    var match = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  }

  /** "2026-12-25" → "25 Aralık 2026, Cuma" */
  function formatDateLong(dateStr) {
    var parts = parseDateParts(dateStr);
    if (!parts || parts.month < 1 || parts.month > 12) return '';
    var date = new Date(parts.year, parts.month - 1, parts.day);
    return parts.day + ' ' + MONTH_NAMES[parts.month - 1] + ' ' + parts.year + ', ' + DAY_NAMES[date.getDay()];
  }

  /** "2026-12-25" → "25 Ara" */
  function formatDayShort(dateStr) {
    var parts = parseDateParts(dateStr);
    if (!parts || parts.month < 1 || parts.month > 12) return '';
    var month = MONTH_NAMES[parts.month - 1];
    return parts.day + ' ' + month.slice(0, 3);
  }

  /** dateStr bugünse "Bugün", yarınsa "Yarın", değilse haftanın günü. */
  function dayLabel(dateStr, todayStr) {
    var parts = parseDateParts(dateStr);
    var today = parseDateParts(todayStr);
    if (!parts || !today) return '';
    var date = new Date(parts.year, parts.month - 1, parts.day);
    var base = new Date(today.year, today.month - 1, today.day);
    var diff = Math.round((date.getTime() - base.getTime()) / 86400000);
    if (diff === 0) return 'Bugün';
    if (diff === 1) return 'Yarın';
    return DAY_NAMES[date.getDay()];
  }

  /** "2026-12-25T14:15" → "14:15" */
  function formatClock(iso) {
    var match = String(iso || '').match(/T(\d{2}:\d{2})/);
    return match ? match[1] : '';
  }

  /** "2026-12-25T14:00" → "14:00" (saatlik tahmin etiketi) */
  function formatHour(iso) {
    return formatClock(iso);
  }

  function formatHourShort(iso) {
    var clock = formatClock(iso);
    return clock ? clock.slice(0, 2) : '';
  }

  /* ------------------------------- URL'ler ------------------------------- */

  function clampInt(value, min, max, fallback) {
    var number = Math.floor(Number(value));
    if (!Number.isFinite(number)) return fallback;
    return Math.max(min, Math.min(max, number));
  }

  function buildGeocodeURL(query, count, language) {
    var params = new URLSearchParams();
    params.set('name', String(query === null || query === undefined ? '' : query).trim());
    params.set('count', String(clampInt(count, 1, 20, 6)));
    params.set('language', language || 'tr');
    params.set('format', 'json');
    return GEOCODE_BASE + '?' + params.toString();
  }

  function buildForecastURL(options) {
    var opts = options || {};
    var latitude = Number(opts.latitude);
    var longitude = Number(opts.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new TypeError('Geçerli bir enlem ve boylam gerekli.');
    }
    var unit = opts.unit === 'imperial' ? 'imperial' : 'metric';
    var params = new URLSearchParams();
    params.set('latitude', String(latitude));
    params.set('longitude', String(longitude));
    params.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure');
    params.set('hourly', 'temperature_2m,weather_code,precipitation_probability,is_day');
    params.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max');
    params.set('timezone', 'auto');
    params.set('forecast_days', String(clampInt(opts.days, 1, 16, 7)));
    params.set('temperature_unit', unit === 'imperial' ? 'fahrenheit' : 'celsius');
    params.set('wind_speed_unit', unit === 'imperial' ? 'mph' : 'kmh');
    return FORECAST_BASE + '?' + params.toString();
  }

  /* ----------------------------- Normalizasyon ---------------------------- */

  function finite(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  /**
   * Open-Meteo yanıtını uygulamanın kullandığı sade biçime çevirir.
   * Zorunlu alanlar eksikse veya bozuksa null döner.
   */
  function normalizeForecast(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var current = raw.current;
    var hourly = raw.hourly;
    var daily = raw.daily;
    if (!current || typeof current !== 'object') return null;
    if (!hourly || !hourly.time || !hourly.temperature_2m) return null;
    if (!daily || !daily.time || !daily.weather_code || !daily.temperature_2m_max || !daily.temperature_2m_min) return null;

    var temp = finite(current.temperature_2m);
    if (temp === null) return null;

    var hourlyLength = Math.min(hourly.time.length, hourly.temperature_2m.length);
    var hourlyList = [];
    for (var i = 0; i < hourlyLength; i++) {
      var hourTemp = finite(hourly.temperature_2m[i]);
      if (hourTemp === null) continue;
      hourlyList.push({
        time: String(hourly.time[i]),
        temp: hourTemp,
        code: finite(hourly.weather_code ? hourly.weather_code[i] : null) === null ? 0 : hourly.weather_code[i],
        precipProb: finite(hourly.precipitation_probability ? hourly.precipitation_probability[i] : null) === null ? 0 : hourly.precipitation_probability[i],
        isDay: hourly.is_day ? hourly.is_day[i] !== 0 : true
      });
    }

    var dailyLength = Math.min(
      daily.time.length,
      daily.weather_code.length,
      daily.temperature_2m_max.length,
      daily.temperature_2m_min.length
    );
    var dailyList = [];
    for (var d = 0; d < dailyLength; d++) {
      var max = finite(daily.temperature_2m_max[d]);
      var min = finite(daily.temperature_2m_min[d]);
      if (max === null || min === null) continue;
      dailyList.push({
        date: String(daily.time[d]),
        code: finite(daily.weather_code[d]) === null ? 0 : daily.weather_code[d],
        max: max,
        min: min,
        precipProb: finite(daily.precipitation_probability_max ? daily.precipitation_probability_max[d] : null) === null ? 0 : daily.precipitation_probability_max[d],
        sunrise: daily.sunrise ? daily.sunrise[d] || null : null,
        sunset: daily.sunset ? daily.sunset[d] || null : null,
        uvMax: finite(daily.uv_index_max ? daily.uv_index_max[d] : null)
      });
    }
    if (!dailyList.length || !hourlyList.length) return null;

    return {
      timezone: typeof raw.timezone === 'string' ? raw.timezone : '',
      current: {
        time: String(current.time || ''),
        temp: temp,
        apparent: finite(current.apparent_temperature) === null ? temp : current.apparent_temperature,
        humidity: finite(current.relative_humidity_2m),
        precipitation: finite(current.precipitation) === null ? 0 : current.precipitation,
        code: finite(current.weather_code) === null ? 0 : current.weather_code,
        isDay: current.is_day === undefined ? true : current.is_day !== 0,
        wind: finite(current.wind_speed_10m) === null ? 0 : current.wind_speed_10m,
        pressure: finite(current.surface_pressure),
        sunrise: dailyList[0].sunrise,
        sunset: dailyList[0].sunset,
        uvMax: dailyList[0].uvMax
      },
      hourly: hourlyList,
      daily: dailyList
    };
  }

  /** Şu andan itibaren ilk `count` saatlik kaydı döndürür. */
  function hourlyFromNow(hourly, nowIso, count) {
    var list = Array.isArray(hourly) ? hourly : [];
    var limit = clampInt(count, 1, 72, 24);
    if (!list.length) return [];
    var key = String(nowIso || '').slice(0, 13);
    var start = 0;
    if (key.length === 13) {
      start = -1;
      for (var i = 0; i < list.length; i++) {
        if (String(list[i].time).slice(0, 13) >= key) { start = i; break; }
      }
      if (start === -1) return [];
    }
    return list.slice(start, start + limit);
  }

  /** Günlük min–max aralığını haftalık aralığa göre yüzdeye çevirir. */
  function tempRangePercent(min, max, weekMin, weekMax) {
    var span = weekMax - weekMin;
    if (!Number.isFinite(span) || span <= 0) return { left: 0, width: 100 };
    var left = ((min - weekMin) / span) * 100;
    var right = ((max - weekMin) / span) * 100;
    left = Math.max(0, Math.min(100, left));
    right = Math.max(0, Math.min(100, right));
    return { left: Math.round(left), width: Math.max(4, Math.round(right - left)) };
  }

  /** Geocoding sonucunu sade yer nesnesine çevirir. */
  function normalizePlace(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var latitude = Number(raw.latitude);
    var longitude = Number(raw.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    var name = String(raw.name || '').trim();
    if (!name) return null;
    return {
      id: raw.id === undefined ? null : raw.id,
      name: name,
      admin1: String(raw.admin1 || '').trim(),
      country: String(raw.country || '').trim(),
      countryCode: String(raw.country_code || '').trim(),
      latitude: latitude,
      longitude: longitude,
      timezone: String(raw.timezone || '').trim(),
      population: finite(raw.population)
    };
  }

  function samePlace(a, b) {
    if (!a || !b) return false;
    return Math.abs(a.latitude - b.latitude) < 0.02 && Math.abs(a.longitude - b.longitude) < 0.02;
  }

  return {
    GEOCODE_BASE: GEOCODE_BASE,
    FORECAST_BASE: FORECAST_BASE,
    DAY_NAMES: DAY_NAMES,
    MONTH_NAMES: MONTH_NAMES,
    WMO_CODES: WMO_CODES,
    describeWeather: describeWeather,
    iconKeyFor: iconKeyFor,
    themeFor: themeFor,
    celsiusToFahrenheit: celsiusToFahrenheit,
    fahrenheitToCelsius: fahrenheitToCelsius,
    convertTemp: convertTemp,
    formatTemp: formatTemp,
    convertWind: convertWind,
    formatWind: formatWind,
    formatPrecip: formatPrecip,
    formatPercent: formatPercent,
    formatDateLong: formatDateLong,
    formatDayShort: formatDayShort,
    dayLabel: dayLabel,
    formatClock: formatClock,
    formatHour: formatHour,
    formatHourShort: formatHourShort,
    buildGeocodeURL: buildGeocodeURL,
    buildForecastURL: buildForecastURL,
    normalizeForecast: normalizeForecast,
    hourlyFromNow: hourlyFromNow,
    tempRangePercent: tempRangePercent,
    normalizePlace: normalizePlace,
    samePlace: samePlace
  };
});
