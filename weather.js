/**
 * weather.js — Módulo de clima para KronoView
 * Proveedor: Open-Meteo con ubicaciones predefinidas y guardadas
 */
const KronoWeather = (() => {
  const DEFAULT_CITY = {
    id: "ciudad-de-mexico",
    name: "Ciudad de México",
    lat: 19.4326,
    lon: -99.1332,
    timezone: "America/Mexico_City",
    isPrimary: true
  };

  const PRESET_CITIES = [
    DEFAULT_CITY,
    { id: "new-york", name: "Nueva York", lat: 40.7128, lon: -74.006, timezone: "America/New_York" },
    { id: "tokyo", name: "Tokio", lat: 35.6762, lon: 139.6503, timezone: "Asia/Tokyo" }
  ];

  const SEARCH_CATALOG = [
    { id: "madrid", name: "Madrid", lat: 40.4168, lon: -3.7038, timezone: "Europe/Madrid" },
    { id: "miami", name: "Miami", lat: 25.7617, lon: -80.1918, timezone: "America/New_York" },
    { id: "london", name: "Londres", lat: 51.5072, lon: -0.1276, timezone: "Europe/London" },
    { id: "seattle", name: "Seattle", lat: 47.6062, lon: -122.3321, timezone: "America/Los_Angeles" },
    { id: "reykjavik", name: "Reikiavik", lat: 64.1466, lon: -21.9426, timezone: "Atlantic/Reykjavik" }
  ];

  const CACHE_PREFIX = "kronoview_weather_v3_";
  const CACHE_TTL = 10 * 60 * 1000;

  const buildUrl = (lat, lon, tz = "auto") =>
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${encodeURIComponent(lat)}` +
    `&longitude=${encodeURIComponent(lon)}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day` +
    `&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,visibility,uv_index` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max` +
    `&forecast_days=10` +
    `&timezone=${encodeURIComponent(tz)}`;

  const WMO_MAP = {
    0: { desc: "Despejado", day: "☀️", night: "🌙", skyDay: "clearDay", skyNight: "clearNight" },
    1: { desc: "Mayormente despejado", day: "🌤️", night: "🌙", skyDay: "clearDay", skyNight: "clearNight" },
    2: { desc: "Parcialmente nublado", day: "⛅", night: "🌥️", skyDay: "cloudy", skyNight: "clearNight" },
    3: { desc: "Nublado", day: "☁️", night: "☁️", skyDay: "cloudy", skyNight: "cloudy" },
    45: { desc: "Neblina", day: "🌫️", night: "🌫️", skyDay: "cloudy", skyNight: "cloudy" },
    48: { desc: "Neblina densa", day: "🌫️", night: "🌫️", skyDay: "cloudy", skyNight: "cloudy" },
    51: { desc: "Llovizna ligera", day: "🌦️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    53: { desc: "Llovizna moderada", day: "🌦️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    55: { desc: "Llovizna intensa", day: "🌧️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    61: { desc: "Lluvia ligera", day: "🌧️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    63: { desc: "Lluvia moderada", day: "🌧️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    65: { desc: "Lluvia fuerte", day: "🌧️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    80: { desc: "Chubascos leves", day: "🌦️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    81: { desc: "Chubascos", day: "🌧️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    82: { desc: "Chubascos fuertes", day: "🌧️", night: "🌧️", skyDay: "rain", skyNight: "rain" },
    95: { desc: "Tormenta eléctrica", day: "⛈️", night: "⛈️", skyDay: "thunderstorm", skyNight: "thunderstorm" },
    96: { desc: "Tormenta con granizo", day: "⛈️", night: "⛈️", skyDay: "thunderstorm", skyNight: "thunderstorm" },
    99: { desc: "Tormenta fuerte", day: "⛈️", night: "⛈️", skyDay: "thunderstorm", skyNight: "thunderstorm" }
  };

  function mapWMO(code, isDay = 1) {
    const item = WMO_MAP[code] || WMO_MAP[0];
    return {
      icon: isDay ? item.day : item.night,
      desc: item.desc,
      sky: isDay ? item.skyDay : item.skyNight
    };
  }

  function cardinalDir(deg = 0) {
    const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
    return dirs[Math.round(((deg % 360) / 45)) % 8];
  }

  function formatShortHour(isoStr) {
    const part = (isoStr || "").split("T")[1] || "00:00";
    return part.slice(0, 5);
  }

  function readCache(key = DEFAULT_CITY.id) {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.timestamp || !parsed.data) return null;
      if (Date.now() - parsed.timestamp > CACHE_TTL) return null;
      return parsed.data;
    } catch (_) {
      return null;
    }
  }

  function writeCache(key, data) {
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ data, timestamp: Date.now() }));
    } catch (_) {}
  }

  function normalize(json, cityMeta = DEFAULT_CITY) {
    const cur = json.current || {};
    const hourlyRaw = json.hourly || {};
    const dailyRaw = json.daily || {};

    const times = hourlyRaw.time || [];
    const temps = hourlyRaw.temperature_2m || [];
    const feelsArr = hourlyRaw.apparent_temperature || [];
    const humArr = hourlyRaw.relative_humidity_2m || [];
    const precipProbArr = hourlyRaw.precipitation_probability || [];
    const codes = hourlyRaw.weather_code || [];
    const winds = hourlyRaw.wind_speed_10m || [];
    const windDirs = hourlyRaw.wind_direction_10m || [];
    const visArr = hourlyRaw.visibility || [];
    const uvArr = hourlyRaw.uv_index || [];

    const isDay = cur.is_day !== undefined ? cur.is_day : 1;
    const currentMeta = mapWMO(cur.weather_code ?? 0, isDay);

    const nowMs = Date.now();
    let startIdx = times.findIndex((t) => new Date(t).getTime() >= nowMs - 3600000);
    if (startIdx < 0) startIdx = 0;

    const hourly = [];
    for (let i = startIdx; i < Math.min(startIdx + 24, times.length); i++) {
      const d = new Date(times[i]);
      const h = d.getHours();
      const meta = mapWMO(codes[i] ?? 0, h >= 6 && h < 19 ? 1 : 0);
      hourly.push({
        label: i === startIdx ? "Ahora" : `${String(h).padStart(2, "0")}:00`,
        hour: `${String(h).padStart(2, "0")}:00`,
        temp: Math.round(temps[i] ?? 0),
        feelsLike: Math.round(feelsArr[i] ?? temps[i] ?? 0),
        humidity: Math.round(humArr[i] ?? 0),
        precipProb: Math.round(precipProbArr[i] ?? 0),
        wind: Math.round(winds[i] ?? 0),
        windDir: Math.round(windDirs[i] ?? 0),
        icon: meta.icon,
        desc: meta.desc
      });
    }

    const dayNames = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const dailyTimes = dailyRaw.time || [];
    const daily = dailyTimes.map((dateStr, idx) => {
      const dt = new Date(`${dateStr}T12:00:00`);
      const meta = mapWMO(dailyRaw.weather_code?.[idx] ?? 0, 1);
      return {
        dateStr,
        dayNum: dt.getDate(),
        label: idx === 0 ? "Hoy" : dayNames[dt.getDay()],
        icon: meta.icon,
        desc: meta.desc,
        low: Math.round(dailyRaw.temperature_2m_min?.[idx] ?? 0),
        high: Math.round(dailyRaw.temperature_2m_max?.[idx] ?? 0),
        precipProb: Math.round(dailyRaw.precipitation_probability_max?.[idx] ?? 0),
        precipSum: Number((dailyRaw.precipitation_sum?.[idx] ?? 0).toFixed(1)),
        uvMax: Math.round(dailyRaw.uv_index_max?.[idx] ?? 0),
        sunrise: formatShortHour(dailyRaw.sunrise?.[idx]),
        sunset: formatShortHour(dailyRaw.sunset?.[idx])
      };
    });

    const today = daily[0] || {
      low: Math.round(cur.temperature_2m ?? 0) - 3,
      high: Math.round(cur.temperature_2m ?? 0) + 4,
      sunrise: "06:15",
      sunset: "17:45",
      precipSum: 0
    };
    const uvNow = Math.round(uvArr[startIdx] ?? today.uvMax ?? 2);
    const visKm = Math.max(1, Math.round((visArr[startIdx] ?? 10000) / 1000));
    const windDeg = Math.round(cur.wind_direction_10m ?? 45);
    const gusts = Math.round(cur.wind_gusts_10m ?? (cur.wind_speed_10m ?? 0) + 6);
    const pressure = Math.round(cur.surface_pressure ?? 1013);

    const localTime = (() => {
      try {
        return new Intl.DateTimeFormat("es-GT", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
          timeZone: cityMeta.timezone || "America/Mexico_City"
        }).format(new Date());
      } catch (_) {
        return "--:--";
      }
    })();

    return {
      id: cityMeta.id,
      location: cityMeta.name,
      lat: cityMeta.lat,
      lon: cityMeta.lon,
      isPrimary: Boolean(cityMeta.isPrimary),
      localTime,
      temp: Math.round(cur.temperature_2m ?? 0),
      low: today.low,
      high: today.high,
      feelsLike: Math.round(cur.apparent_temperature ?? 0),
      humidity: Math.round(cur.relative_humidity_2m ?? 0),
      wind: Math.round(cur.wind_speed_10m ?? 0),
      gusts,
      windDeg,
      windCardinal: cardinalDir(windDeg),
      pressure,
      visibility: visKm,
      uvIndex: uvNow,
      precipToday: today.precipSum,
      sunrise: today.sunrise,
      sunset: today.sunset,
      icon: currentMeta.icon,
      desc: currentMeta.desc,
      sky: currentMeta.sky,
      summary: `${currentMeta.desc}. Ráfagas de viento de hasta ${gusts} km/h.`,
      hourly,
      daily,
      updatedAt: new Date().toISOString()
    };
  }

  return {
    DEFAULT_CITY,
    PRESET_CITIES,
    SEARCH_CATALOG,
    getCached(cityId = DEFAULT_CITY.id) {
      return readCache(cityId);
    },
    async fetchCityWeather(cityMeta = DEFAULT_CITY) {
      const cached = readCache(cityMeta.id);
      try {
        const res = await fetch(buildUrl(cityMeta.lat, cityMeta.lon, cityMeta.timezone), {
          cache: "no-cache",
          headers: { Accept: "application/json" }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const normalized = normalize(json, cityMeta);
        writeCache(cityMeta.id, normalized);
        return normalized;
      } catch (_) {
        return cached || null;
      }
    },
    async fetchWeatherData(lat = DEFAULT_CITY.lat, lon = DEFAULT_CITY.lon) {
      return this.fetchCityWeather({ ...DEFAULT_CITY, lat, lon });
    }
  };
})();

window.KronoWeather = KronoWeather;