<div align="center">

# 🌦️ Neon Hava

**Open-Meteo verileriyle çalışan, Türkçe arayüzlü, neon cyberpunk hava durumu uygulaması. API anahtarı gerekmez.**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](#)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](#)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](#)
[![Open-Meteo](https://img.shields.io/badge/Open--Meteo-ücretsiz%20API-00F0FF?style=for-the-badge&labelColor=0D1117)](https://open-meteo.com/)
[![Test](https://img.shields.io/badge/test-13%20geçti-3DF5A5?style=for-the-badge&labelColor=0D1117)](#-testler)
[![Lisans](https://img.shields.io/badge/lisans-MIT-FF2BD6?style=for-the-badge&labelColor=0D1117)](LICENSE)

[🌤️ Canlı Demo](https://rushflex.github.io/neon-weather/) · [📦 GitHub](https://github.com/rushflex/neon-weather) · [👤 Rush Flex](https://github.com/rushflex)

<img src="ekran-goruntusu.png" alt="Neon Hava hava durumu uygulaması" width="100%" />

</div>

## ✨ Özellikler

- **Anlık hava durumu** — büyük sıcaklık, hissedilen sıcaklık, Türkçe durum etiketi (WMO kodları) ve günün en yüksek / en düşük değerleri.
- **8 ayrıntı kutucuğu** — en yüksek, en düşük, nem, rüzgar, yağış ihtimali, basınç, UV indeksi (Düşük → Aşırı) ve gün doğumu / batımı.
- **Saatlik tahmin** — mevcut saatten itibaren 24 saat; yatay kaydırılabilir liste, ok butonları, "Şimdi" vurgusu,yağış ihtimali rozetleri.
- **7 günlük tahmin** — Bugün / Yarın / haftanın günleri, tarih, hava durumu ikonu, yağış ihtimali ve haftalık aralığa göre konumlanan sıcaklık çubukları.
- **Şehir arama** — Open-Meteo Geocoding ile Türkçe sonuçlar; 280 ms gecikmeli arama, klavyeyle gezinme (↑ ↓), Enter ile seçme, Escape ile kapatma, "Sonuç bulunamadı" durumu.
- **Hızlı şehirler** — İstanbul, Ankara, İzmir, Bursa, Antalya, Trabzon çipleri; aktif şehir vurgulanır.
- **Konumum** — tarayıcı konumunu alır (HTTPS gerekir), Türkçe şehir adı için ters coğrafi kodlama dener (BigDataCloud, isteğe bağlı), başarısız olursa "Konumum" adıyla devam eder. İzin reddi, zaman aşımı ve bilinmeyen konum için ayrı Türkçe mesajlar.
- **°C / °F geçişi** — tek tıkla anında dönüşüm; sıcaklık, hissedilen, rüzgar (km/sa ↔ mil/sa) ve günlük aralıklar dahil. Yeniden istek atılmaz.
- **Dinamik atmosfer temaları** — açık gündüz, açık gece, bulutlu, yağmur, kar, fırtına ve sis için hero arka planı ve ikonlar değişir.
- **Kalıcı tercihler** — son seçilen şehir ve birim `localStorage`'da (`neon-weather:v1`) tutulur; açılışta otomatik yüklenir, diğer sekmelerle `storage` olayı üzerinden eşitlenir.
- **Sağlam hata yönetimi** — ilk yükleme başarısız olursa açıklayıcı hata paneli ve "Tekrar dene"; veri varken yenileme başarısız olursa eski şehir/veri korunur ve toast uyarısı gösterilir.
- **Çevrimdışı bildirimi** — bağlantı kesilince üstte bilgi şeridi çıkar; bağlantı gelince otomatik yenilenir.
- **Erişilebilirlik** — `combobox` / `listbox` ARIA rolleri, `aria-activedescendant`, `aria-pressed` birim ve şehir çipleri, `aria-live` bildirimler, görünür odak halkaları, "İçeriğe geç" bağlantısı.
- **Sıfır bağımlılık** — framework yok, build adımı yok; Google Fonts yüklenemezse sistem yazı tipleri devreye girer.

## 🚀 Canlıda

**https://rushflex.github.io/neon-weather/**

## 🔌 Veri kaynağı: Open-Meteo (API anahtarı yok)

| Amaç | Uç nokta | Kullanılan parametreler |
| --- | --- | --- |
| Şehir arama | `geocoding-api.open-meteo.com/v1/search` | `name`, `count=6`, `language=tr`, `format=json` |
| Hava durumu | `api.open-meteo.com/v1/forecast` | `current`, `hourly`, `daily`, `timezone=auto`, `forecast_days=7` |
| Konum adı (isteğe bağlı) | `api.bigdatacloud.net/data/reverse-geocode-client` | `latitude`, `longitude`, `localityLanguage=tr` |

- Tahmin verisi her zaman **metrik** (Celsius, km/sa) istenir; °F ve mil/sa dönüşümü tarayıcıda yapılır. Böylece birim değiştirmek ağ isteği gerektirmez.
- İstekler `AbortController` ile iptal edilebilir; art arda şehir değiştirildiğinde yalnızca son isteğin sonucu ekrana yazılır.
- Ters coğrafi kodlama 4 saniyelik zaman aşımına sahiptir ve başarısız olursa uygulama "Konumum" adıyla çalışmaya devam eder.

### WMO hava durumu kodları

`assets/js/weather.js` içindeki `WMO_CODES` tablosu 28 kodu Türkçeye çevirir: açık (0), az / parçalı bulutlu (1–2), kapalı (3), sis (45, 48), çisenti (51–57), yağmur (61–67, 80–82), kar (71–77, 85–86) ve fırtına (95–99). Bilinmeyen kodlar "Bilinmeyen hava durumu" olarak gösterilir.

## 🧠 Çekirdek modül (`NeonWeather`)

Tüm dönüştürme, biçimlendirme, URL üretme ve normalizasyon mantığı `assets/js/weather.js` içindedir (UMD: tarayıcıda `window.NeonWeather`, Node'da `require`). Ağ isteği yapmaz; test edilebilir saf fonksiyonlardan oluşur.

| Fonksiyon | Açıklama |
| --- | --- |
| `describeWeather(code)` | `{ label, icon, group }` — WMO kodunun Türkçe karşılığı |
| `iconKeyFor(icon, isDay)` / `themeFor(code, isDay)` | İkon anahtarı / arka plan teması |
| `celsiusToFahrenheit` · `fahrenheitToCelsius` · `convertTemp` · `formatTemp` | Sıcaklık dönüşümü ve `14°` biçimlendirme |
| `convertWind` · `formatWind` · `formatPrecip` · `formatPercent` | Rüzgar, yağış ve yüzde biçimlendirme (`%87`, `0,4 mm`) |
| `formatDateLong` · `formatDayShort` · `dayLabel` · `formatClock` · `formatHour` | Türkçe tarih / saat etiketleri |
| `buildGeocodeURL(query, count?, language?)` | Geocoding isteği URL'si |
| `buildForecastURL({ latitude, longitude, unit?, days? })` | Tahmin isteği URL'si (geçersiz koordinatta `TypeError`) |
| `normalizeForecast(raw)` | Open-Meteo yanıtını `{ timezone, current, hourly, daily }` biçimine indirger; bozuk veride `null` |
| `hourlyFromNow(hourly, nowIso, count?)` | Mevcut saatten itibaren ilk `count` saatlik kaydı döndürür |
| `tempRangePercent(min, max, weekMin, weekMax)` | Günlük sıcaklık çubuğunun `{ left, width }` yüzdeleri |
| `normalizePlace(raw)` · `samePlace(a, b)` | Geocoding sonucunu sadeleştirir / iki konumu karşılaştırır |

```js
const W = require('./assets/js/weather.js');
W.describeWeather(61);                              // { label: 'Hafif yağmurlu', icon: 'rain', group: 'rain' }
W.formatTemp(14.4, 'metric');                       // '14°'
W.formatTemp(14.4, 'imperial');                     // '58°'
W.dayLabel('2026-12-26', '2026-12-25');             // 'Yarın'
W.buildForecastURL({ latitude: 41.01, longitude: 28.97, days: 7 });
```

## 🧪 Testler

```bash
node --test tests/
# veya
npm test
```

13 birim testi: WMO eşlemesi, tema/ikon seçimi, sıcaklık–rüzgar–yağış dönüşümleri, Türkçe tarih etiketleri, geocoding ve tahmin URL'leri, `normalizeForecast` (eksik/bozuk veri dahil), `hourlyFromNow`, sıcaklık aralığı yüzdeleri ve konum yardımcıları. Testler ağa çıkmaz; sabit örnek yanıt kullanır.

## 🗂️ Dosya yapısı

```
neon-weather/
├── index.html
├── assets/
│   ├── css/style.css
│   ├── img/favicon.svg
│   └── js/
│       ├── weather.js          # Saf çekirdek: dönüşümler, URL'ler, normalizasyon (UMD)
│       └── app.js              # Arayüz: arama, konum, render, temalar, hata durumları
├── tests/weather.test.js       # 13 birim testi (node:test)
├── package.json
├── ekran-goruntusu.png
├── LICENSE
└── README.md
```

## 🖥️ Yerelde çalıştırma

Kurulum gerekmez; `index.html` dosyasını açman yeterli. Konum özelliği için `localhost` veya HTTPS kullan:

```bash
python -m http.server 8080
# veya
npx serve .
```

Ardından `http://localhost:8080` adresine git. (Yerel IP üzerinden HTTP ile açıldığında tarayıcılar konum iznini engeller; "Konumum" butonu bu durumda HTTPS gerektiğini bildirir.)

## 🎨 Özelleştirme

- **Renkler ve temalar:** `assets/css/style.css` → `:root` değişkenleri ve `[data-theme="..."]` blokları (`--hero-a`, `--hero-b`).
- **Hızlı şehirler:** `assets/js/app.js` → `PRESETS` dizisi.
- **Saatlik saat sayısı / gün sayısı:** `app.js` → `HOURLY_COUNT`, `FORECAST_DAYS`.
- **Arama gecikmesi:** `app.js` → `SEARCH_DEBOUNCE`.
- **Türkçe etiketler:** `weather.js` → `WMO_CODES`, `DAY_NAMES`, `MONTH_NAMES`.

## 🔐 Gizlilik

Uygulamanın kendi sunucusu yoktur. Şehir araması ve hava durumu istekleri doğrudan tarayıcıdan Open-Meteo'ya gider; konum yalnızca sen "Konumum" butonuna bastığında ve izin verdiğinde alınır, hiçbir yere kaydedilmez. Seçtiğin şehir ve birim yalnızca tarayıcının `localStorage`'ında tutulur.

## 📄 Lisans

[MIT](LICENSE) © 2026 [Rush Flex](https://github.com/rushflex)
