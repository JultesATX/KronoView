(function () {
  "use strict";

  const FALLBACK_PRIMARY = {
    id: "cdmx-default",
    name: "Ciudad de México",
    lat: 19.4326,
    lon: -99.1332,
    timezone: "America/Mexico_City",
    isPrimary: true,
    isFallback: true
  };

  const EXTRA_DEFAULT_CITIES = [
    { id: "new-york", name: "Nueva York", lat: 40.7128, lon: -74.006, timezone: "America/New_York" },
    { id: "tokyo", name: "Tokio", lat: 35.6762, lon: 139.6503, timezone: "Asia/Tokyo" },
    { id: "london", name: "Londres", lat: 51.5072, lon: -0.1276, timezone: "Europe/London" }
  ];

  const SEARCH_CITIES = [
    { id: "cdmx", name: "Ciudad de México", lat: 19.4326, lon: -99.1332, timezone: "America/Mexico_City" },
    { id: "miami", name: "Miami", lat: 25.7617, lon: -80.1918, timezone: "America/New_York" },
    { id: "denver", name: "Denver", lat: 39.7392, lon: -104.9903, timezone: "America/Denver" },
    { id: "chicago", name: "Chicago", lat: 41.8781, lon: -87.6298, timezone: "America/Chicago" },
    { id: "sydney", name: "Sídney", lat: -33.8688, lon: 151.2093, timezone: "Australia/Sydney" },
    { id: "los-angeles", name: "Los Ángeles", lat: 34.0522, lon: -118.2437, timezone: "America/Los_Angeles" },
    { id: "paris", name: "París", lat: 48.8566, lon: 2.3522, timezone: "Europe/Paris" },
    { id: "seattle", name: "Seattle", lat: 47.6062, lon: -122.3321, timezone: "America/Los_Angeles" },
    { id: "reykjavik", name: "Reikiavik", lat: 64.1466, lon: -21.9426, timezone: "Atlantic/Reykjavik" },
    { id: "honolulu", name: "Honolulú", lat: 21.3069, lon: -157.8583, timezone: "Pacific/Honolulu" }
  ];

  const LIQUID_ICONS = {
    sun: `<svg class="lg-wx-svg" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id="lgSunGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
          <stop offset="55%" stop-color="#ffe89e" stop-opacity="0.94"/>
          <stop offset="100%" stop-color="#ffbe44" stop-opacity="0.88"/>
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="16" fill="url(#lgSunGrad)" stroke="rgba(255,255,255,0.9)" stroke-width="1.6"/>
    </svg>`,
    moon: `<svg class="lg-wx-svg" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lgMoonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
          <stop offset="60%" stop-color="#e2e8f0" stop-opacity="0.86"/>
          <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.72"/>
        </linearGradient>
      </defs>
      <path d="M41 14a18 18 0 1 0 11 32 15 15 0 0 1-11-32z" fill="url(#lgMoonGrad)" stroke="rgba(255,255,255,0.9)" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`,
    cloud: `<svg class="lg-wx-svg" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lgCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
          <stop offset="65%" stop-color="#f1f5f9" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.75"/>
        </linearGradient>
      </defs>
      <path d="M20 48h25a11 11 0 0 0 2-21.8A15 15 0 0 0 18.2 23 11.5 11.5 0 0 0 20 48z" fill="url(#lgCloudGrad)" stroke="rgba(255,255,255,0.92)" stroke-width="1.7" stroke-linejoin="round"/>
    </svg>`,
    partlyDay: `<svg class="lg-wx-svg" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="24" cy="24" r="11" fill="rgba(255,232,145,0.96)" stroke="rgba(255,255,255,0.9)" stroke-width="1.3"/>
      <path d="M22 49h24a10 10 0 0 0 1.8-19.8A13.5 13.5 0 0 0 21.6 26 10.5 10.5 0 0 0 22 49z" fill="rgba(255,255,255,0.92)" stroke="rgba(255,255,255,0.95)" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`,
    partlyNight: `<svg class="lg-wx-svg" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M27 12a12 12 0 1 0 8 21 10 10 0 0 1-8-21z" fill="rgba(241,245,249,0.94)" stroke="rgba(255,255,255,0.9)" stroke-width="1.3"/>
      <path d="M22 49h24a10 10 0 0 0 1.8-19.8A13.5 13.5 0 0 0 21.6 26 10.5 10.5 0 0 0 22 49z" fill="rgba(255,255,255,0.9)" stroke="rgba(255,255,255,0.95)" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`,
    rain: `<svg class="lg-wx-svg" viewBox="0 0 64 64" aria-hidden="true">
      <path d="M19 42h26a10.5 10.5 0 0 0 1.9-20.8A14 14 0 0 0 19.6 18 11 11 0 0 0 19 42z" fill="rgba(255,255,255,0.92)" stroke="rgba(255,255,255,0.95)" stroke-width="1.6"/>
      <line x1="24" y1="47" x2="21" y2="55" stroke="rgba(186,230,253,0.95)" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="33" y1="47" x2="30" y2="55" stroke="rgba(186,230,253,0.95)" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="42" y1="47" x2="39" y2="55" stroke="rgba(186,230,253,0.95)" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`
  };

  function getLiquidWeatherSvg(skyKind, isDay = 1) {
    if (skyKind === "rain" || skyKind === "thunderstorm") return LIQUID_ICONS.rain;
    if (skyKind === "partly") return isDay ? LIQUID_ICONS.partlyDay : LIQUID_ICONS.partlyNight;
    if (skyKind === "cloudy") return LIQUID_ICONS.cloud;
    return isDay ? LIQUID_ICONS.sun : LIQUID_ICONS.moon;
  }

  const WMO_MAP = {
    0: { desc: "Despejado", iconDay: "☀️", iconNight: "🌙", skyDay: "clearDay", skyNight: "clearNight", liquidKind: "clear" },
    1: { desc: "Mayormente despejado", iconDay: "🌤️", iconNight: "🌙", skyDay: "clearDay", skyNight: "clearNight", liquidKind: "partly" },
    2: { desc: "Parcialmente nublado", iconDay: "⛅", iconNight: "🌥️", skyDay: "cloudy", skyNight: "clearNight", liquidKind: "partly" },
    3: { desc: "Nublado", iconDay: "☁️", iconNight: "☁️", skyDay: "cloudy", skyNight: "cloudy", liquidKind: "cloudy" },
    45: { desc: "Neblina", iconDay: "🌫️", iconNight: "🌫️", skyDay: "cloudy", skyNight: "cloudy", liquidKind: "cloudy" },
    48: { desc: "Niebla", iconDay: "🌫️", iconNight: "🌫️", skyDay: "cloudy", skyNight: "cloudy", liquidKind: "cloudy" },
    51: { desc: "Llovizna ligera", iconDay: "🌦️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    53: { desc: "Llovizna", iconDay: "🌦️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    55: { desc: "Llovizna fuerte", iconDay: "🌧️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    61: { desc: "Lluvia ligera", iconDay: "🌧️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    63: { desc: "Lluvia", iconDay: "🌧️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    65: { desc: "Lluvia intensa", iconDay: "🌧️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    71: { desc: "Nieve ligera", iconDay: "🌨️", iconNight: "🌨️", skyDay: "snow", skyNight: "snow", liquidKind: "cloudy" },
    73: { desc: "Nieve", iconDay: "❄️", iconNight: "❄️", skyDay: "snow", skyNight: "snow", liquidKind: "cloudy" },
    75: { desc: "Nieve intensa", iconDay: "❄️", iconNight: "❄️", skyDay: "snow", skyNight: "snow", liquidKind: "cloudy" },
    80: { desc: "Chubascos", iconDay: "🌦️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    81: { desc: "Chubascos", iconDay: "🌧️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    82: { desc: "Chubascos fuertes", iconDay: "🌧️", iconNight: "🌧️", skyDay: "rain", skyNight: "rain", liquidKind: "rain" },
    95: { desc: "Tormenta eléctrica", iconDay: "⛈️", iconNight: "⛈️", skyDay: "thunderstorm", skyNight: "thunderstorm", liquidKind: "rain" },
    96: { desc: "Tormenta", iconDay: "⛈️", iconNight: "⛈️", skyDay: "thunderstorm", skyNight: "thunderstorm", liquidKind: "rain" },
    99: { desc: "Tormenta fuerte", iconDay: "⛈️", iconNight: "⛈️", skyDay: "thunderstorm", skyNight: "thunderstorm", liquidKind: "rain" }
  };

  const PHANTOM_RAIN_CODES = new Set([51, 53, 55, 61, 63, 65, 80, 81, 82]);

  function cToDisplay(celsius, unit) {
    const val = Number(celsius ?? 0);
    return unit === "F" ? Math.round((val * 9) / 5 + 32) : Math.round(val);
  }

  function kmhToDisplay(kmh, unit) {
    const val = Number(kmh ?? 0);
    return unit === "F" ? `${Math.round(val * 0.621371)} mph` : `${Math.round(val)} km/h`;
  }

  function skyCodeFromCloudCover(cloudCover = 15) {
    const cc = Number(cloudCover ?? 15);
    if (cc < 25) return 0;
    if (cc < 55) return 1;
    if (cc < 85) return 2;
    return 3;
  }

  function decodeCalibratedWmo(rawCode, isDay = 1, { precipMm = 0, precipProb = null, cloudCover = 20, minMm = 0.25, minProb = 55 } = {}) {
    let effectiveCode = Number(rawCode ?? 0);
    if (PHANTOM_RAIN_CODES.has(effectiveCode)) {
      const hasRealRain = Number(precipMm ?? 0) >= minMm;
      const hasHighProb = precipProb === null ? true : Number(precipProb) >= minProb;
      if (!hasRealRain || !hasHighProb) {
        effectiveCode = skyCodeFromCloudCover(cloudCover);
      }
    }
    const entry = WMO_MAP[effectiveCode] || WMO_MAP[0];
    return {
      desc: entry.desc,
      icon: isDay ? entry.iconDay : entry.iconNight,
      sky: isDay ? entry.skyDay : entry.skyNight,
      liquidKind: entry.liquidKind || "clear",
      isDay: isDay ? 1 : 0
    };
  }

  function formatShortTime(isoStr) {
    if (!isoStr || !isoStr.includes("T")) return "--:--";
    return isoStr.split("T")[1].slice(0, 5);
  }

  function format12hShort(isoStr) {
    const raw = formatShortTime(isoStr);
    if (!raw.includes(":")) return raw;
    const [hStr, mStr] = raw.split(":");
    const h24 = Number(hStr);
    const suffix = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${mStr}<small>${suffix}</small>`;
  }

  function formatHourSlot12h(hour24) {
    const h = Number(hour24) % 24;
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}${suffix}`;
  }

  function getZoneHourMinute(timeZone, nowDate = new Date()) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: timeZone || "America/Mexico_City"
      }).formatToParts(nowDate);
      const hour = Number(parts.find((p) => p.type === "hour")?.value ?? nowDate.getHours());
      const minute = Number(parts.find((p) => p.type === "minute")?.value ?? nowDate.getMinutes());
      return {
        hour,
        minute,
        formatted: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
      };
    } catch (_) {
      const hour = nowDate.getHours();
      const minute = nowDate.getMinutes();
      return {
        hour,
        minute,
        formatted: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
      };
    }
  }

  function buildOpenMeteoUrl(loc) {
    return (
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${encodeURIComponent(loc.lat)}` +
      `&longitude=${encodeURIComponent(loc.lon)}` +
      `&temperature_unit=celsius` +
      `&wind_speed_unit=kmh` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,cloud_cover,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day` +
      `&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,cloud_cover,weather_code,wind_speed_10m,visibility,uv_index` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max` +
      `&forecast_days=10` +
      `&timezone=${encodeURIComponent(loc.timezone || "auto")}`
    );
  }

  function normalizeCelsiusBase(json, loc, nowDate = new Date()) {
    const cur = json.current || {};
    const hourlyRaw = json.hourly || {};
    const dailyRaw = json.daily || {};
    const resolvedTz = json.timezone || loc.timezone || "America/Mexico_City";

    const zoneClock = getZoneHourMinute(resolvedTz, nowDate);
    const isDayNow = zoneClock.hour >= 6 && zoneClock.hour < 19 ? 1 : 0;
    const isDay = cur.is_day !== undefined ? cur.is_day : isDayNow;

    const times = hourlyRaw.time || [];
    const tempsC = hourlyRaw.temperature_2m || [];
    const precipProbArr = hourlyRaw.precipitation_probability || [];
    const precipMmArr = hourlyRaw.precipitation || [];
    const cloudCoverArr = hourlyRaw.cloud_cover || [];
    const codes = hourlyRaw.weather_code || [];
    const windsKmh = hourlyRaw.wind_speed_10m || [];
    const visArr = hourlyRaw.visibility || [];
    const uvArr = hourlyRaw.uv_index || [];

    const nowMs = nowDate.getTime();
    let startIdx = times.findIndex((t) => new Date(t).getTime() >= nowMs - 3600000);
    if (startIdx < 0) startIdx = 0;

    const meta = decodeCalibratedWmo(cur.weather_code ?? 0, isDay, {
      precipMm: cur.precipitation ?? precipMmArr[startIdx] ?? 0,
      precipProb: precipProbArr[startIdx] ?? null,
      cloudCover: cur.cloud_cover ?? cloudCoverArr[startIdx] ?? 20,
      minMm: 0.25,
      minProb: 50
    });

    const hourly = [];
    for (let i = startIdx; i < Math.min(startIdx + 24, times.length); i++) {
      const slotOffset = i - startIdx;
      const slotDate = new Date(nowMs + slotOffset * 3600000);
      const slotClock = getZoneHourMinute(resolvedTz, slotDate);
      const h = times[i] ? new Date(times[i]).getHours() : slotClock.hour;
      const slotIsDay = h >= 6 && h < 19 ? 1 : 0;
      const hMeta = decodeCalibratedWmo(codes[i] ?? 0, slotIsDay, {
        precipMm: precipMmArr[i] ?? 0,
        precipProb: precipProbArr[i] ?? 0,
        cloudCover: cloudCoverArr[i] ?? 20,
        minMm: 0.4,
        minProb: 55
      });
      hourly.push({
        label: slotOffset === 0 ? "Ahora" : `${String(slotClock.hour).padStart(2, "0")}:00`,
        shortLabel12h: formatHourSlot12h(slotClock.hour),
        tempC: Number(tempsC[i] ?? 0),
        precipProb: Math.round(precipProbArr[i] ?? 0),
        windKmh: Number(windsKmh[i] ?? 0),
        icon: hMeta.icon,
        desc: hMeta.desc,
        liquidKind: hMeta.liquidKind,
        isDay: slotIsDay
      });
    }

    const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const dailyTimes = dailyRaw.time || [];
    const daily = dailyTimes.map((dateStr, idx) => {
      const dProb = Math.round(dailyRaw.precipitation_probability_max?.[idx] ?? 0);
      const dSum = Number((dailyRaw.precipitation_sum?.[idx] ?? 0).toFixed(1));
      const dMeta = decodeCalibratedWmo(dailyRaw.weather_code?.[idx] ?? 0, 1, {
        precipMm: dSum,
        precipProb: dProb,
        cloudCover: dProb >= 35 ? 60 : 20,
        minMm: 2.0,
        minProb: 55
      });
      const dt = new Date(`${dateStr}T12:00:00`);
      return {
        label: idx === 0 ? "Hoy" : dayNames[dt.getDay()],
        icon: dMeta.icon,
        desc: dMeta.desc,
        lowC: Number(dailyRaw.temperature_2m_min?.[idx] ?? 0),
        highC: Number(dailyRaw.temperature_2m_max?.[idx] ?? 0),
        precipProb: dProb,
        precipSum: dSum,
        uvMax: Math.round(dailyRaw.uv_index_max?.[idx] ?? 0),
        sunrise: formatShortTime(dailyRaw.sunrise?.[idx]),
        sunset: formatShortTime(dailyRaw.sunset?.[idx])
      };
    });

    const today = daily[0] || {
      lowC: Number(cur.temperature_2m ?? 0) - 3,
      highC: Number(cur.temperature_2m ?? 0) + 4,
      sunrise: "06:14",
      sunset: "17:42",
      precipSum: 0,
      uvMax: 2
    };

    return {
      id: loc.id,
      name: loc.name,
      timezone: resolvedTz,
      isPrimary: Boolean(loc.isPrimary),
      isDay: meta.isDay,
      localTime: zoneClock.formatted,
      tempC: Number(cur.temperature_2m ?? 0),
      lowC: today.lowC,
      highC: today.highC,
      feelsLikeC: Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
      humidity: Math.round(cur.relative_humidity_2m ?? 0),
      windKmh: Number(cur.wind_speed_10m ?? 0),
      gustsKmh: Number(cur.wind_gusts_10m ?? Number(cur.wind_speed_10m ?? 0) + 8),
      pressure: Math.round(cur.surface_pressure ?? 1013),
      visibilityKm: Math.max(1, Math.round((visArr[startIdx] ?? 10000) / 1000)),
      uvIndex: Math.round(uvArr[startIdx] ?? today.uvMax ?? 1),
      precipToday: today.precipSum,
      sunriseShort: format12hShort(dailyRaw.sunrise?.[0]),
      sunset: formatShortTime(dailyRaw.sunset?.[0]),
      icon: meta.icon,
      desc: meta.desc,
      sky: meta.sky,
      liquidKind: meta.liquidKind,
      hourly,
      daily
    };
  }

  function projectToUnit(base, unit) {
    return {
      ...base,
      temp: cToDisplay(base.tempC, unit),
      low: cToDisplay(base.lowC, unit),
      high: cToDisplay(base.highC, unit),
      feelsLike: cToDisplay(base.feelsLikeC, unit),
      windText: kmhToDisplay(base.windKmh, unit),
      gustsText: kmhToDisplay(base.gustsKmh, unit),
      hourly: (base.hourly || []).map((h) => ({
        ...h,
        temp: cToDisplay(h.tempC, unit),
        windText: kmhToDisplay(h.windKmh, unit)
      })),
      daily: (base.daily || []).map((d) => ({
        ...d,
        low: cToDisplay(d.lowC, unit),
        high: cToDisplay(d.highC, unit)
      }))
    };
  }

  window.KronoSystem.registerApp({
    name: "weather",
    init({ $, system, store }) {
      const UNIT_KEY = "kronoview_weather_unit_v1";
      const EXTRA_CITIES_KEY = "kronoview_weather_extra_cities_v1";
      const PRIMARY_LOC_KEY = "kronoview_weather_primary_loc_v1";
      const BASE_CACHE_PREFIX = "kronoview_weather_base_c_v2_";

      let unit = localStorage.getItem(UNIT_KEY) === "F" ? "F" : "C";

      let primaryLocation = (() => {
        try {
          const saved = JSON.parse(localStorage.getItem(PRIMARY_LOC_KEY) || "null");
          if (saved && typeof saved.lat === "number" && typeof saved.lon === "number" && saved.name) {
            return { ...saved, id: "my-location", isPrimary: true };
          }
        } catch (_) {}
        return null;
      })();

      let extraCities = (() => {
        try {
          const saved = JSON.parse(localStorage.getItem(EXTRA_CITIES_KEY) || "null");
          if (Array.isArray(saved)) {
            return saved.filter((x) => x && x.id !== "cdmx-default" && x.id !== "my-location");
          }
        } catch (_) {}
        return EXTRA_DEFAULT_CITIES.map((x) => ({ ...x }));
      })();

      let activeCityId = "my-location";
      let editMode = false;
      let celsiusBaseMap = new Map();
      let requestEpoch = 0;

      function getAllLocations() {
        const primary = primaryLocation || { ...FALLBACK_PRIMARY };
        return [primary, ...extraCities];
      }

      function saveState() {
        try {
          localStorage.setItem(UNIT_KEY, unit);
          localStorage.setItem(EXTRA_CITIES_KEY, JSON.stringify(extraCities));
          if (primaryLocation) {
            localStorage.setItem(PRIMARY_LOC_KEY, JSON.stringify(primaryLocation));
          }
        } catch (_) {}
      }

      function readBaseCache(loc) {
        try {
          const raw = localStorage.getItem(`${BASE_CACHE_PREFIX}${loc.id}`);
          return raw ? JSON.parse(raw) : null;
        } catch (_) {
          return null;
        }
      }

      function writeBaseCache(loc, baseData) {
        try {
          localStorage.setItem(`${BASE_CACHE_PREFIX}${loc.id}`, JSON.stringify(baseData));
        } catch (_) {}
      }

      function applySkyToCanvas(skyKind) {
        if (window.KronoSkyCanvas && typeof window.KronoSkyCanvas.setSky === "function") {
          window.KronoSkyCanvas.setSky(skyKind);
        }
      }

      function syncUnitMenuCheckmarks() {
        const cCheck = $("wx-unit-c-check");
        const fCheck = $("wx-unit-f-check");
        if (cCheck) cCheck.classList.toggle("hidden", unit !== "C");
        if (fCheck) fCheck.classList.toggle("hidden", unit !== "F");
      }

      function renderPrimarySummary(data) {
        if (!data) return;
        window.__kronoCurrentPrimarySky = data.sky;

        // Pill superior derecha de la pantalla principal
        if ($("face-weather-icon")) $("face-weather-icon").textContent = data.icon;
        if ($("face-weather-temp")) $("face-weather-temp").textContent = `${data.temp}°`;

        // Carátula de Clima (#face-style-weather) con íconos Crystal Glass
        const isDayNow = data.isDay !== undefined ? data.isDay : data.sky !== "clearNight";
        if ($("wf-cond-ico")) {
          $("wf-cond-ico").innerHTML = getLiquidWeatherSvg(data.liquidKind || data.sky, isDayNow ? 1 : 0);
        }
        if ($("wf-cond")) $("wf-cond").textContent = data.desc;
        if ($("wf-hl")) $("wf-hl").textContent = `H:${data.high}° L:${data.low}°`;
        if ($("wf-giant-temp")) $("wf-giant-temp").textContent = `${data.temp}°`;

        // Próximos 4 bloques horarios en la carátula de Clima (+1h, +4h, +7h, +10h)
        const hourly = data.hourly || [];
        const slotOffsets = [1, 4, 7, 10];
        slotOffsets.forEach((hrIdx, slotPos) => {
          const entry = hourly[hrIdx] || hourly[slotPos];
          const lblEl = $(`wf-h${slotPos}-label`);
          const icoEl = $(`wf-h${slotPos}-ico`);
          const tmpEl = $(`wf-h${slotPos}-temp`);
          if (entry) {
            if (lblEl) lblEl.textContent = entry.shortLabel12h || entry.label;
            if (icoEl) {
              const slotIsDay = entry.isDay !== undefined ? entry.isDay : !String(entry.icon).includes("🌙");
              const slotKind =
                entry.liquidKind ||
                (String(entry.desc).toLowerCase().includes("lluv")
                  ? "rain"
                  : String(entry.desc).toLowerCase().includes("nubl")
                  ? "cloudy"
                  : "clear");
              icoEl.innerHTML = getLiquidWeatherSvg(slotKind, slotIsDay ? 1 : 0);
            }
            if (tmpEl) tmpEl.textContent = `${entry.temp}°`;
          }
        });

        // Widget de amanecer y atardecer
        if ($("hs-sunrise-time")) $("hs-sunrise-time").innerHTML = data.sunriseShort;
        if ($("hs-sunset-time")) $("hs-sunset-time").textContent = `Atardecer: ${data.sunset}`;
      }

      function renderActiveWeatherView() {
        syncUnitMenuCheckmarks();
        const all = getAllLocations();
        const primaryLoc = all[0];
        const primaryBase = primaryLoc ? celsiusBaseMap.get(primaryLoc.id) : null;
        if (primaryBase) {
          const primaryProjected = projectToUnit({ ...primaryBase, name: primaryLoc.name }, unit);
          renderPrimarySummary(primaryProjected);
        }

        const weatherModalOpen = Boolean($("modal-weather")?.classList.contains("is-open"));
        const activeLoc = weatherModalOpen
          ? all.find((x) => x.id === activeCityId) || primaryLoc
          : primaryLoc;
        if (!activeLoc) return;
        if (weatherModalOpen) activeCityId = activeLoc.id;

        const base = celsiusBaseMap.get(activeLoc.id);
        renderCitiesList();
        if (!base) return;

        const data = projectToUnit({ ...base, name: activeLoc.name }, unit);
        applySkyToCanvas(data.sky);

        if ($("weather-modal-city")) $("weather-modal-city").textContent = data.name;
        if ($("wx-topbar-sub")) {
          $("wx-topbar-sub").textContent = activeLoc.isPrimary ? "Mi ubicación" : data.localTime;
        }
        if ($("wd-big-icon")) $("wd-big-icon").innerHTML = getLiquidWeatherSvg(data.liquidKind || data.sky, data.isDay !== undefined ? data.isDay : data.sky !== "clearNight" ? 1 : 0);
        if ($("wd-big-temp")) $("wd-big-temp").textContent = `${data.temp}°`;
        if ($("wd-big-desc")) {
          $("wd-big-desc").textContent = `${data.desc} · Máx ${data.high}° Mín ${data.low}°`;
        }
        if ($("wd-feels")) $("wd-feels").textContent = `${data.feelsLike}°`;
        if ($("wd-humidity")) $("wd-humidity").textContent = `${data.humidity}%`;
        if ($("wd-wind")) $("wd-wind").textContent = data.windText;
        if ($("wd-sunset")) $("wd-sunset").textContent = data.sunset;

        const hourlyStrip = $("wx-hourly-strip");
        if (hourlyStrip) {
          hourlyStrip.innerHTML = (data.hourly || [])
            .slice(0, 12)
            .map(
              (h) => `
                <div class="wx-hour-col">
                  <span>${h.label}</span>
                  <span class="wx-hour-icon">${getLiquidWeatherSvg(h.liquidKind || h.sky, h.isDay ? 1 : 0)}</span>
                  <strong>${h.temp}°</strong>
                </div>`
            )
            .join("");
        }

        const dailyList = $("wx-daily-list");
        if (dailyList) {
          dailyList.innerHTML = (data.daily || [])
            .map(
              (d) => `
                <div class="wx-day-row">
                  <span class="wx-day-name">${d.label}</span>
                  <span>${getLiquidWeatherSvg(d.liquidKind || d.sky, 1)}</span>
                  <span class="wx-day-lo">${d.low}°</span>
                  <span class="wx-day-hi">${d.high}°</span>
                </div>`
            )
            .join("");
        }
      }

      function renderCitiesList() {
        const listEl = $("wx-cities-list");
        if (!listEl) return;
        const all = getAllLocations();

        listEl.innerHTML = all
          .map((loc) => {
            const base = celsiusBaseMap.get(loc.id);
            const d = base ? projectToUnit({ ...base, name: loc.name }, unit) : null;
            const tempStr = d ? `${d.temp}°` : "--°";
            const condStr = d ? d.desc : "Cargando...";
            const hiLoStr = d ? `Máx: ${d.high}° Mín: ${d.low}°` : "";
            const subStr = loc.isPrimary ? "Mi ubicación" : (d ? d.localTime : "");
            const delBtn =
              editMode && !loc.isPrimary
                ? `<button type="button" class="wx-city-del-btn" data-wx-del="${loc.id}" aria-label="Eliminar ciudad">✕</button>`
                : "";

            return `
              <div class="wx-city-card ${loc.id === activeCityId ? "is-selected" : ""}" data-wx-select="${loc.id}">
                <div class="wx-city-left">
                  <strong>${loc.name}</strong>
                  <small>${subStr}</small>
                  <span>${condStr}</span>
                </div>
                <div class="wx-city-right">
                  <span class="wx-city-temp">${tempStr}</span>
                  <small>${hiLoStr}</small>
                  ${delBtn}
                </div>
              </div>`;
          })
          .join("");
      }

      function renderSearchResults(query = "") {
        const box = $("wx-search-results");
        if (!box) return;
        const q = query.trim().toLowerCase();
        if (!q) {
          box.classList.add("hidden");
          box.innerHTML = "";
          return;
        }
        const matches = SEARCH_CITIES.filter((c) => c.name.toLowerCase().includes(q));
        box.classList.remove("hidden");
        box.innerHTML = matches.length
          ? matches
              .map(
                (c) =>
                  `<button type="button" class="glass-chip" data-wx-add-city="${c.id}">${c.name} · ${c.timezone.split("/")[1]?.replace("_", " ") || ""}</button>`
              )
              .join("")
          : `<span class="clock-sleep-sub">Sin coincidencias</span>`;
      }

      async function loadLocationWeather(loc, epoch) {
        const cachedBase = readBaseCache(loc);
        if (cachedBase && !celsiusBaseMap.has(loc.id)) {
          celsiusBaseMap.set(loc.id, { ...cachedBase, name: loc.name });
          renderActiveWeatherView();
        }

        try {
          const res = await fetch(buildOpenMeteoUrl(loc), { cache: "no-cache" });
          if (!res.ok) throw new Error("Weather fetch failed");
          const json = await res.json();
          if (epoch !== requestEpoch) return;

          const baseData = normalizeCelsiusBase(json, loc, new Date());
          celsiusBaseMap.set(loc.id, baseData);
          writeBaseCache(loc, baseData);
          renderActiveWeatherView();
        } catch (_) {
          if (epoch !== requestEpoch) return;
          if (!celsiusBaseMap.has(loc.id)) {
            const nowHr = new Date().getHours();
            const isDayFallback = nowHr >= 6 && nowHr < 19 ? 1 : 0;
            const fallbackClock = getZoneHourMinute(loc.timezone || "America/Mexico_City", new Date());
            celsiusBaseMap.set(loc.id, {
              id: loc.id,
              name: loc.name,
              timezone: loc.timezone || "America/Mexico_City",
              isPrimary: Boolean(loc.isPrimary),
              isDay: isDayFallback,
              localTime: fallbackClock.formatted,
              tempC: 22,
              lowC: 12,
              highC: 24,
              feelsLikeC: 22,
              humidity: 48,
              windKmh: 11,
              gustsKmh: 16,
              pressure: 1018,
              visibilityKm: 10,
              uvIndex: 7,
              precipToday: 0,
              sunriseShort: "06:48<small>AM</small>",
              sunset: "18:02",
              icon: isDayFallback ? "⛅" : "🌙",
              desc: isDayFallback ? "Parcialmente nublado" : "Mayormente despejado",
              sky: isDayFallback ? "cloudy" : "clearNight",
              liquidKind: "partly",
              hourly: [
                { label: "19:00", shortLabel12h: "7PM", tempC: 20, icon: "🌙", desc: "Despejado", liquidKind: "clear", isDay: 0 },
                { label: "22:00", shortLabel12h: "10PM", tempC: 17, icon: "🌙", desc: "Despejado", liquidKind: "clear", isDay: 0 },
                { label: "01:00", shortLabel12h: "1AM", tempC: 14, icon: "☁️", desc: "Nublado", liquidKind: "cloudy", isDay: 0 },
                { label: "04:00", shortLabel12h: "4AM", tempC: 12, icon: "☁️", desc: "Nublado", liquidKind: "cloudy", isDay: 0 }
              ],
              daily: []
            });
          }
          renderActiveWeatherView();
        }
      }

      async function refreshAllLocations() {
        const epoch = ++requestEpoch;
        const all = getAllLocations();
        await Promise.all(all.map((loc) => loadLocationWeather(loc, epoch)));
      }

      async function reverseGeocodeName(lat, lon) {
        try {
          const rev = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=es`
          );
          const geo = await rev.json();
          const addr = geo.address || {};
          return addr.city || addr.town || addr.village || addr.municipality || addr.state || "Mi Ubicación";
        } catch (_) {
          return "Mi Ubicación";
        }
      }

      async function detectIpLocationFallback() {
        try {
          const res = await fetch("https://ipapi.co/json/", { cache: "no-cache" });
          if (!res.ok) return false;
          const ipData = await res.json();
          const lat = Number(ipData.latitude);
          const lon = Number(ipData.longitude);
          if (Number.isNaN(lat) || Number.isNaN(lon)) return false;

          primaryLocation = {
            id: "my-location",
            name: ipData.city || ipData.region || "Mi Ubicación",
            lat: Number(lat.toFixed(4)),
            lon: Number(lon.toFixed(4)),
            timezone: ipData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "auto",
            isPrimary: true
          };
          if (activeCityId === "cdmx-default") activeCityId = "my-location";
          saveState();
          await refreshAllLocations();
          return true;
        } catch (_) {
          return false;
        }
      }

      function detectRealLocation(forcePrompt = false) {
        if (!("geolocation" in navigator)) {
          if (!primaryLocation) {
            detectIpLocationFallback().then((ok) => {
              if (!ok) refreshAllLocations();
            });
          } else {
            refreshAllLocations();
          }
          return;
        }

        if (primaryLocation && !forcePrompt) {
          refreshAllLocations();
        }

        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const lat = Number(pos.coords.latitude.toFixed(4));
            const lon = Number(pos.coords.longitude.toFixed(4));
            const cityName = await reverseGeocodeName(lat, lon);

            primaryLocation = {
              id: "my-location",
              name: cityName,
              lat,
              lon,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "auto",
              isPrimary: true
            };
            if (activeCityId === "cdmx-default") activeCityId = "my-location";
            saveState();
            refreshAllLocations();
          },
          async () => {
            if (!primaryLocation) {
              const ok = await detectIpLocationFallback();
              if (!ok) refreshAllLocations();
            } else {
              refreshAllLocations();
            }
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
        );
      }

      const menuBtn = $("wx-more-menu-btn");
      const menuPopover = $("wx-more-popover");
      if (menuBtn && menuPopover) {
        menuBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          menuPopover.classList.toggle("hidden");
        });
        document.addEventListener("click", (e) => {
          if (!menuPopover.contains(e.target) && e.target !== menuBtn) {
            menuPopover.classList.add("hidden");
          }
        });
      }

      if ($("wx-action-edit-list")) {
        $("wx-action-edit-list").addEventListener("click", () => {
          editMode = !editMode;
          menuPopover?.classList.add("hidden");
          renderCitiesList();
        });
      }

      if ($("wx-unit-c")) {
        $("wx-unit-c").addEventListener("click", () => {
          unit = "C";
          saveState();
          menuPopover?.classList.add("hidden");
          renderActiveWeatherView();
        });
      }

      if ($("wx-unit-f")) {
        $("wx-unit-f").addEventListener("click", () => {
          unit = "F";
          saveState();
          menuPopover?.classList.add("hidden");
          renderActiveWeatherView();
        });
      }

      if ($("wx-cities-list")) {
        $("wx-cities-list").addEventListener("click", (e) => {
          const delBtn = e.target.closest("[data-wx-del]");
          if (delBtn) {
            e.stopPropagation();
            const delId = delBtn.getAttribute("data-wx-del");
            extraCities = extraCities.filter((c) => c.id !== delId);
            if (activeCityId === delId) {
              activeCityId = getAllLocations()[0].id;
            }
            saveState();
            renderActiveWeatherView();
            return;
          }

          const card = e.target.closest("[data-wx-select]");
          if (card) {
            const selectedId = card.getAttribute("data-wx-select");
            if (selectedId) {
              activeCityId = selectedId;
              renderActiveWeatherView();
            }
          }
        });
      }

      if ($("wx-search-input")) {
        $("wx-search-input").addEventListener("input", (e) => {
          renderSearchResults(e.target.value);
        });
      }

      if ($("wx-search-results")) {
        $("wx-search-results").addEventListener("click", (e) => {
          const addBtn = e.target.closest("[data-wx-add-city]");
          if (!addBtn) return;
          const cityId = addBtn.getAttribute("data-wx-add-city");
          const city = SEARCH_CITIES.find((c) => c.id === cityId);
          if (!city) return;
          if (!extraCities.some((x) => x.id === city.id)) {
            extraCities.push({ ...city });
            activeCityId = city.id;
            saveState();
            const epoch = ++requestEpoch;
            loadLocationWeather(city, epoch);
          }
          if ($("wx-search-input")) $("wx-search-input").value = "";
          renderSearchResults("");
        });
      }

      if ($("btn-refresh-gps")) {
        $("btn-refresh-gps").addEventListener("click", () => {
          menuPopover?.classList.add("hidden");
          detectRealLocation(true);
        });
      }

      system.on("clock:tick", () => {
        const nowDate = new Date();
        const use24 = Boolean(store.getPrefs().use24Hour);
        const fmt = system.formatClockDisplay(nowDate, use24);

        if ($("wf-clock")) {
          $("wf-clock").textContent = use24 ? fmt.fullStr : `${fmt.hourPart}:${fmt.minutePart}`;
        }

        const all = getAllLocations();
        const activeLoc = all.find((x) => x.id === activeCityId) || all[0];
        if (!activeLoc) return;
        const zoneClock = getZoneHourMinute(activeLoc.timezone || "America/Mexico_City", nowDate);
        if ($("wx-topbar-sub") && !activeLoc.isPrimary) {
          $("wx-topbar-sub").textContent = zoneClock.formatted;
        }
      });

      system.on("system:reset", () => {
        unit = "C";
        primaryLocation = null;
        extraCities = EXTRA_DEFAULT_CITIES.map((x) => ({ ...x }));
        activeCityId = "my-location";
        editMode = false;
        celsiusBaseMap.clear();
        localStorage.removeItem(PRIMARY_LOC_KEY);
        saveState();
        detectRealLocation(false);
      });

      detectRealLocation(false);
      setInterval(() => refreshAllLocations(), 15 * 60 * 1000);
    }
  });
})();
