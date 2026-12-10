(function () {
  "use strict";

  const PREFS_KEY = "kronoview_prefs_v2";
  const ALARMS_KEY = "kronoview_alarms_v2";
  const REMINDERS_KEY = "kronoview_reminders_v2";
  const TODOIST_CACHE_KEY = "kronoview_todoist_cache_v1";

  const defaultPrefs = {
    faceStyle: "glass",
    wallpaper: "images/walpaper_0.png",
    brightness: 92,
    scrim: 15,
    glassOpacity: 35,
    glassBlur: 18,
    themeMode: "dark",
    use24Hour: false,
    darkMode: true,
    nightMode: false,
    keepScreenAwake: false,
    focusMode: "off",
    sleepModeActive: false,
    sleepScheduleEnabled: false,
    sleepScheduleTime: "22:00",
    sleepScheduleLastDay: "",
    sleepIdleSeconds: 30,
    userName: "Usuario",
    todoistToken: ""
  };

  let prefs = { ...defaultPrefs };
  let alarms = [];

  function loadPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (saved && typeof saved === "object") {
        prefs = { ...defaultPrefs, ...saved };
        if (!["light", "dark", "auto"].includes(saved.themeMode)) {
          prefs.themeMode = saved.darkMode === false ? "light" : "dark";
        }
        prefs.darkMode = prefs.themeMode === "dark"
          || (prefs.themeMode === "auto" && Boolean(saved.darkMode));
      }
    } catch (_) {
      prefs = { ...defaultPrefs };
    }
    return prefs;
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function setPref(key, value) {
    prefs[key] = value;
    savePrefs();
    return prefs;
  }

  function getPrefs() {
    return prefs;
  }

  function resetPrefs() {
    prefs = { ...defaultPrefs };
    alarms = [];
    try {
      localStorage.removeItem(PREFS_KEY);
      localStorage.removeItem(ALARMS_KEY);
      localStorage.removeItem(REMINDERS_KEY);
      localStorage.removeItem(TODOIST_CACHE_KEY);
    } catch (_) {}
    return prefs;
  }

  function loadAlarms() {
    try {
      const saved = JSON.parse(localStorage.getItem(ALARMS_KEY) || "null");
      alarms = Array.isArray(saved) ? saved : [];
    } catch (_) {
      alarms = [];
    }
    return alarms;
  }

  function saveAlarms() {
    try {
      localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
    } catch (_) {}
  }

  function getAlarms() {
    return alarms;
  }

  function setAlarms(nextAlarms) {
    alarms = Array.isArray(nextAlarms) ? nextAlarms : [];
    saveAlarms();
    return alarms;
  }

  window.KronoStore = {
    PREFS_KEY,
    ALARMS_KEY,
    REMINDERS_KEY,
    TODOIST_CACHE_KEY,
    defaultPrefs,
    loadPrefs,
    savePrefs,
    setPref,
    getPrefs,
    resetPrefs,
    loadAlarms,
    saveAlarms,
    getAlarms,
    setAlarms
  };
})();