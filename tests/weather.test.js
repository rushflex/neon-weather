'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../assets/js/weather.js');

function fixture() {
  return {
    latitude: 41.01,
    longitude: 28.97,
    timezone: 'Europe/Istanbul',
    current: {
      time: '2026-12-25T13:45',
      interval: 900,
      temperature_2m: 11.4,
      relative_humidity_2m: 87,
      apparent_temperature: 10.9,
      is_day: 1,
      precipitation: 0.2,
      weather_code: 3,
      wind_speed_10m: 5.2,
      surface_pressure: 1015.3
    },
    hourly: {
      time: ['2026-12-25T12:00', '2026-12-25T13:00', '2026-12-25T14:00', '2026-12-25T15:00'],
      temperature_2m: [12.1, 11.9, 11.4, 10.8],
      weather_code: [3, 3, 61, 61],
      precipitation_probability: [10, 20, 55, 70],
      is_day: [1, 1, 1, 0]
    },
    daily: {
      time: ['2026-12-25', '2026-12-26', '2026-12-27'],
      weather_code: [61, 3, 0],
      temperature_2m_max: [13.2, 11.0, 12.5],
      temperature_2m_min: [6.8, 5.4, 4.1],
      sunrise: ['2026-12-25T07:28', '2026-12-26T07:29', '2026-12-27T07:29'],
      sunset: ['2026-12-25T17:37', '2026-12-26T17:38', '2026-12-27T17:38'],
      precipitation_probability_max: [80, 35, 0],
      uv_index_max: [1.4, 1.8, 2.1]
    }
  };
}

test('describeWeather WMO kodlarını Türkçe etiketler', () => {
  assert.deepEqual(W.describeWeather(0), { label: 'Açık', icon: 'clear', group: 'clear' });
  assert.deepEqual(W.describeWeather(2), { label: 'Parçalı bulutlu', icon: 'partly', group: 'cloud' });
  assert.equal(W.describeWeather(45).label, 'Sisli');
  assert.equal(W.describeWeather(61).group, 'rain');
  assert.equal(W.describeWeather(71).icon, 'snow');
  assert.equal(W.describeWeather(95).group, 'storm');
  assert.equal(W.describeWeather('99').label, 'Şiddetli dolulu fırtına');
  assert.equal(W.describeWeather(999).label, 'Bilinmeyen hava durumu');
  assert.equal(W.describeWeather(undefined).icon, 'cloud');
  assert.equal(Object.keys(W.WMO_CODES).length, 28);
});

test('iconKeyFor ve themeFor gündüz/gece durumunu hesaba katar', () => {
  assert.equal(W.iconKeyFor('clear', true), 'sun');
  assert.equal(W.iconKeyFor('clear', false), 'moon');
  assert.equal(W.iconKeyFor('partly', true), 'partly-day');
  assert.equal(W.iconKeyFor('partly', false), 'partly-night');
  assert.equal(W.iconKeyFor('rain', false), 'rain');
  assert.equal(W.iconKeyFor('clear'), 'sun');

  assert.equal(W.themeFor(0, true), 'clear-day');
  assert.equal(W.themeFor(0, false), 'clear-night');
  assert.equal(W.themeFor(2, true), 'cloudy');
  assert.equal(W.themeFor(45, true), 'fog');
  assert.equal(W.themeFor(53, true), 'rain');
  assert.equal(W.themeFor(65, true), 'rain');
  assert.equal(W.themeFor(75, true), 'snow');
  assert.equal(W.themeFor(95, true), 'storm');
  assert.equal(W.themeFor(12345, true), 'cloudy');
});

test('sıcaklık dönüşümleri ve biçimlendirme', () => {
  assert.equal(W.celsiusToFahrenheit(0), 32);
  assert.equal(W.celsiusToFahrenheit(100), 212);
  assert.equal(W.celsiusToFahrenheit(-40), -40);
  assert.equal(W.fahrenheitToCelsius(32), 0);
  assert.ok(Math.abs(W.fahrenheitToCelsius(212) - 100) < 1e-9);

  assert.equal(W.convertTemp(20, 'metric'), 20);
  assert.equal(W.convertTemp(20, 'imperial'), 68);
  assert.ok(Number.isNaN(W.convertTemp('abc', 'metric')));

  assert.equal(W.formatTemp(14.4, 'metric'), '14°');
  assert.equal(W.formatTemp(-2.6, 'metric'), '-3°');
  assert.equal(W.formatTemp(14.4, 'imperial'), '58°');
  assert.equal(W.formatTemp(NaN, 'metric'), '—');
});

test('rüzgar dönüşümü ve biçimlendirme', () => {
  assert.equal(W.convertWind(10, 'metric'), 10);
  assert.ok(Math.abs(W.convertWind(10, 'imperial') - 6.21371) < 1e-6);
  assert.equal(W.formatWind(12.4, 'metric'), '12 km/sa');
  assert.equal(W.formatWind(10, 'imperial'), '6 mil/sa');
  assert.equal(W.formatWind(undefined, 'metric'), '—');
});

test('yağış ve yüzde biçimlendirme', () => {
  assert.equal(W.formatPrecip(0), '0 mm');
  assert.equal(W.formatPrecip(0.4), '0,4 mm');
  assert.equal(W.formatPrecip(2.56), '2,6 mm');
  assert.equal(W.formatPrecip(12.5), '13 mm');
  assert.equal(W.formatPrecip(-3), '0 mm');
  assert.equal(W.formatPrecip('abc'), '0 mm');

  assert.equal(W.formatPercent(20), '%20');
  assert.equal(W.formatPercent(120), '%100');
  assert.equal(W.formatPercent(-5), '%0');
  assert.equal(W.formatPercent('abc'), '%0');
  assert.equal(W.formatPercent(20.6), '%21');
});

test('Türkçe tarih ve gün etiketleri', () => {
  assert.equal(W.formatDateLong('2026-12-25'), '25 Aralık 2026, Cuma');
  assert.equal(W.formatDateLong('2026-01-01T00:00'), '1 Ocak 2026, Perşembe');
  assert.equal(W.formatDateLong('bozuk'), '');
  assert.equal(W.formatDateLong(''), '');

  assert.equal(W.formatDayShort('2026-12-25'), '25 Ara');
  assert.equal(W.formatDayShort('2026-02-03'), '3 Şub');
  assert.equal(W.formatDayShort('x'), '');

  assert.equal(W.dayLabel('2026-12-25', '2026-12-25'), 'Bugün');
  assert.equal(W.dayLabel('2026-12-26', '2026-12-25'), 'Yarın');
  assert.equal(W.dayLabel('2026-12-27', '2026-12-25'), 'Pazar');
  assert.equal(W.dayLabel('2026-12-24', '2026-12-25'), 'Perşembe');
  assert.equal(W.dayLabel('2026-12-25', 'bozuk'), '');

  assert.equal(W.formatClock('2026-12-25T14:15'), '14:15');
  assert.equal(W.formatHour('2026-12-25T09:00'), '09:00');
  assert.equal(W.formatHourShort('2026-12-25T09:00'), '09');
  assert.equal(W.formatHour('yok'), '');
});

test('buildGeocodeURL parametreleri doğru kodlar', () => {
  const url = new URL(W.buildGeocodeURL('  İstanbul  '));
  assert.equal(url.origin + url.pathname, W.GEOCODE_BASE);
  assert.equal(url.searchParams.get('name'), 'İstanbul');
  assert.equal(url.searchParams.get('count'), '6');
  assert.equal(url.searchParams.get('language'), 'tr');
  assert.equal(url.searchParams.get('format'), 'json');

  const custom = new URL(W.buildGeocodeURL('New York & Co', 3, 'en'));
  assert.equal(custom.searchParams.get('name'), 'New York & Co');
  assert.equal(custom.searchParams.get('count'), '3');
  assert.equal(custom.searchParams.get('language'), 'en');

  assert.equal(new URL(W.buildGeocodeURL('x', 50)).searchParams.get('count'), '20');
  assert.equal(new URL(W.buildGeocodeURL('x', 0)).searchParams.get('count'), '1');
  assert.equal(new URL(W.buildGeocodeURL('x', 'abc')).searchParams.get('count'), '6');
  assert.equal(new URL(W.buildGeocodeURL(null)).searchParams.get('name'), '');
});

test('buildForecastURL metrik ve imperial parametreleri', () => {
  const url = new URL(W.buildForecastURL({ latitude: 41.01, longitude: 28.97 }));
  assert.equal(url.origin + url.pathname, W.FORECAST_BASE);
  assert.equal(url.searchParams.get('latitude'), '41.01');
  assert.equal(url.searchParams.get('longitude'), '28.97');
  assert.equal(url.searchParams.get('timezone'), 'auto');
  assert.equal(url.searchParams.get('forecast_days'), '7');
  assert.equal(url.searchParams.get('temperature_unit'), 'celsius');
  assert.equal(url.searchParams.get('wind_speed_unit'), 'kmh');
  assert.ok(url.searchParams.get('current').includes('apparent_temperature'));
  assert.ok(url.searchParams.get('hourly').includes('precipitation_probability'));
  assert.ok(url.searchParams.get('daily').includes('uv_index_max'));

  const imperial = new URL(W.buildForecastURL({ latitude: '40.7', longitude: '-74', unit: 'imperial', days: 3 }));
  assert.equal(imperial.searchParams.get('latitude'), '40.7');
  assert.equal(imperial.searchParams.get('temperature_unit'), 'fahrenheit');
  assert.equal(imperial.searchParams.get('wind_speed_unit'), 'mph');
  assert.equal(imperial.searchParams.get('forecast_days'), '3');

  assert.equal(new URL(W.buildForecastURL({ latitude: 1, longitude: 2, days: 40 })).searchParams.get('forecast_days'), '16');
  assert.equal(new URL(W.buildForecastURL({ latitude: 1, longitude: 2, days: 0 })).searchParams.get('forecast_days'), '1');
  assert.throws(() => W.buildForecastURL({ longitude: 28 }), TypeError);
  assert.throws(() => W.buildForecastURL({ latitude: 'abc', longitude: 28 }), TypeError);
  assert.throws(() => W.buildForecastURL(), TypeError);
});

test('normalizeForecast Open-Meteo yanıtını sadeleştirir', () => {
  const result = W.normalizeForecast(fixture());
  assert.equal(result.timezone, 'Europe/Istanbul');
  assert.deepEqual(result.current, {
    time: '2026-12-25T13:45',
    temp: 11.4,
    apparent: 10.9,
    humidity: 87,
    precipitation: 0.2,
    code: 3,
    isDay: true,
    wind: 5.2,
    pressure: 1015.3,
    sunrise: '2026-12-25T07:28',
    sunset: '2026-12-25T17:37',
    uvMax: 1.4
  });
  assert.equal(result.hourly.length, 4);
  assert.deepEqual(result.hourly[2], { time: '2026-12-25T14:00', temp: 11.4, code: 61, precipProb: 55, isDay: true });
  assert.equal(result.hourly[3].isDay, false);
  assert.equal(result.daily.length, 3);
  assert.deepEqual(result.daily[0], {
    date: '2026-12-25',
    code: 61,
    max: 13.2,
    min: 6.8,
    precipProb: 80,
    sunrise: '2026-12-25T07:28',
    sunset: '2026-12-25T17:37',
    uvMax: 1.4
  });
  assert.equal(result.daily[2].max, 12.5);
});

test('normalizeForecast eksik alanlara varsayılan uygular ve bozuk veriyi reddeder', () => {
  assert.equal(W.normalizeForecast(null), null);
  assert.equal(W.normalizeForecast({}), null);
  assert.equal(W.normalizeForecast('metin'), null);

  const missingDaily = fixture();
  delete missingDaily.daily;
  assert.equal(W.normalizeForecast(missingDaily), null);

  const badTemp = fixture();
  badTemp.current.temperature_2m = 'ılık';
  assert.equal(W.normalizeForecast(badTemp), null);

  const minimal = {
    current: { time: '2026-01-01T00:00', temperature_2m: 5, is_day: 0 },
    hourly: { time: ['2026-01-01T00:00', '2026-01-01T01:00'], temperature_2m: [5, null] },
    daily: { time: ['2026-01-01'], weather_code: [0], temperature_2m_max: [8], temperature_2m_min: [1] }
  };
  const result = W.normalizeForecast(minimal);
  assert.equal(result.timezone, '');
  assert.equal(result.current.apparent, 5);
  assert.equal(result.current.humidity, null);
  assert.equal(result.current.precipitation, 0);
  assert.equal(result.current.code, 0);
  assert.equal(result.current.isDay, false);
  assert.equal(result.current.wind, 0);
  assert.equal(result.current.pressure, null);
  assert.equal(result.current.sunrise, null);
  assert.equal(result.current.uvMax, null);
  assert.equal(result.hourly.length, 1);
  assert.deepEqual(result.hourly[0], { time: '2026-01-01T00:00', temp: 5, code: 0, precipProb: 0, isDay: true });
  assert.equal(result.daily[0].precipProb, 0);
  assert.equal(result.daily[0].sunrise, null);
  assert.equal(result.daily[0].uvMax, null);

  const noHours = fixture();
  noHours.hourly.temperature_2m = [null, null, null, null];
  assert.equal(W.normalizeForecast(noHours), null);
});

test('hourlyFromNow mevcut saatten itibaren dilim seçer', () => {
  const hourly = W.normalizeForecast(fixture()).hourly;
  const from1315 = W.hourlyFromNow(hourly, '2026-12-25T13:45', 2);
  assert.deepEqual(from1315.map((h) => h.time.slice(11, 16)), ['13:00', '14:00']);

  const from0900 = W.hourlyFromNow(hourly, '2026-12-25T09:00', 2);
  assert.deepEqual(from0900.map((h) => h.time.slice(11, 16)), ['12:00', '13:00']);

  assert.deepEqual(W.hourlyFromNow(hourly, '2026-12-25T20:00', 5), []);
  assert.equal(W.hourlyFromNow(hourly, '2026-12-25T09:00').length, 4);
  assert.equal(W.hourlyFromNow(hourly, '2026-12-25T12:00', 999).length, 4);
  assert.deepEqual(W.hourlyFromNow([], '2026-12-25T12:00', 5), []);
  assert.equal(W.hourlyFromNow(hourly, '', 2).length, 2);
});

test('tempRangePercent haftalık aralığa göre konumlanır', () => {
  assert.deepEqual(W.tempRangePercent(10, 15, 5, 20), { left: 33, width: 33 });
  assert.deepEqual(W.tempRangePercent(5, 20, 5, 20), { left: 0, width: 100 });
  assert.deepEqual(W.tempRangePercent(7, 7, 7, 7), { left: 0, width: 100 });
  assert.deepEqual(W.tempRangePercent(6, 6, 5, 20), { left: 7, width: 4 });
  assert.deepEqual(W.tempRangePercent(19, 25, 5, 20), { left: 93, width: 7 });
});

test('normalizePlace ve samePlace yardımcıları', () => {
  const place = W.normalizePlace({
    id: 745044,
    name: ' İstanbul ',
    admin1: 'İstanbul',
    country: 'Türkiye',
    country_code: 'TR',
    latitude: 41.01384,
    longitude: 28.94966,
    timezone: 'Europe/Istanbul',
    population: 14804116
  });
  assert.deepEqual(place, {
    id: 745044,
    name: 'İstanbul',
    admin1: 'İstanbul',
    country: 'Türkiye',
    countryCode: 'TR',
    latitude: 41.01384,
    longitude: 28.94966,
    timezone: 'Europe/Istanbul',
    population: 14804116
  });

  const minimal = W.normalizePlace({ name: 'Ankara', latitude: '39.92', longitude: '32.85' });
  assert.equal(minimal.latitude, 39.92);
  assert.equal(minimal.admin1, '');
  assert.equal(minimal.country, '');
  assert.equal(minimal.population, null);
  assert.equal(minimal.id, null);

  assert.equal(W.normalizePlace(null), null);
  assert.equal(W.normalizePlace({ name: '   ', latitude: 1, longitude: 2 }), null);
  assert.equal(W.normalizePlace({ name: 'X', latitude: 'abc', longitude: 2 }), null);
  assert.equal(W.normalizePlace({ name: 'X', latitude: 1 }), null);

  assert.equal(W.samePlace(place, minimal), false);
  assert.equal(W.samePlace(place, Object.assign({}, place, { latitude: 41.02, longitude: 28.96 })), true);
  assert.equal(W.samePlace(place, null), false);
  assert.equal(W.samePlace(null, null), false);
});
