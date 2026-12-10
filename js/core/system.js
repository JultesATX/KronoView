(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const DAYS_SHORT = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
  const DAYS_LONG = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
  const MONTHS_SHORT = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  const PROFILE_PHOTO_STORAGE_KEY = "kronoview_profile_photo_v1";
  const MAX_PROFILE_PHOTO_FILE_SIZE = 12 * 1024 * 1024;
  const MAX_PROFILE_PHOTO_DATA_LENGTH = 1_500_000;

  const listeners = new Map();
  const apps = [];
  let wakeLockSentinel = null;
  let hasBooted = false;
  let animTimer = null;
  let profilePhotoCache = null;
  const colorSchemeQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
  const settingsPageTitles = {
    home: "Ajustes",
    profile: "Perfil de usuario",
    general: "General",
    people: "Personas",
    appearance: "Crystal Glass",
    display: "Carátulas y Pantalla"
  };

  function markAnimating(ms = 420) {
    document.body.classList.add("is-animating");
    if (animTimer) clearTimeout(animTimer);
    animTimer = setTimeout(() => {
      document.body.classList.remove("is-animating");
    }, ms);
  }

  function on(event, handler) {
    if (!listeners.has(event)) listeners.set(event, []);
    listeners.get(event).push(handler);
  }

  function emit(event, payload) {
    (listeners.get(event) || []).forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[KronoSystem:${event}]`, err);
      }
    });
  }

  function registerApp(appDef) {
    if (appDef && typeof appDef.init === "function") {
      apps.push(appDef);
    }
  }

  function loadProfilePhoto() {
    if (profilePhotoCache !== null) return profilePhotoCache;
    try {
      profilePhotoCache = localStorage.getItem(PROFILE_PHOTO_STORAGE_KEY) || "";
    } catch (error) {
      profilePhotoCache = "";
      console.error("[KronoSystem:profile-photo:read]", error);
      const status = $("profile-photo-status");
      if (status) status.textContent = "No se pudo acceder al almacenamiento local.";
    }
    return profilePhotoCache;
  }

  function optimizeProfilePhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new TypeError("El archivo seleccionado no es una imagen."));
        return;
      }
      if (file.size > MAX_PROFILE_PHOTO_FILE_SIZE) {
        reject(new RangeError("La imagen supera el límite de 12 MB."));
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        try {
          if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40000000) {
            throw new RangeError("La imagen tiene dimensiones demasiado grandes.");
          }
          const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("No se pudo procesar la imagen en este navegador.");
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const photoData = canvas.toDataURL("image/webp", 0.86);
          if (photoData.length > MAX_PROFILE_PHOTO_DATA_LENGTH) {
            throw new RangeError("La imagen optimizada es demasiado grande para guardarla localmente.");
          }
          resolve(photoData);
        } catch (error) {
          reject(error);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("No se pudo abrir la imagen seleccionada."));
      };
      image.src = objectUrl;
    });
  }

  function openModal(id) {
    const el = $(id);
    if (!el) return;
    if ($("home-sheet")?.classList.contains("is-open")) closeHomeSheet();
    if (id === "modal-settings") {
      showSettingsPage("home");
      const searchInput = $("settings-search-input");
      if (searchInput?.value) {
        searchInput.value = "";
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    markAnimating(380);
    void el.offsetHeight;
    el.classList.add("is-open");
  }

  function closeModal(id) {
    const el = $(id);
    if (!el) return;
    markAnimating(360);
    el.classList.remove("is-open");
  }

  function openControlCenter() {
    const cc = $("control-center");
    if (!cc) return;
    markAnimating(400);
    cc.classList.remove("hidden");
    void cc.offsetHeight;
    cc.classList.add("is-open");
  }

  function closeControlCenter() {
    const cc = $("control-center");
    if (!cc) return;
    markAnimating(360);
    cc.classList.remove("is-open");
    setTimeout(() => {
      if (!cc.classList.contains("is-open")) cc.classList.add("hidden");
    }, 350);
  }

  function openHomeSheet() {
    const hs = $("home-sheet");
    if (!hs) return;
    markAnimating(440);
    hs.classList.remove("hidden");
    void hs.offsetHeight;
    hs.classList.add("is-open");
  }

  function closeHomeSheet() {
    const hs = $("home-sheet");
    if (!hs) return;
    markAnimating(380);
    hs.classList.remove("is-open");
    setTimeout(() => {
      if (!hs.classList.contains("is-open")) hs.classList.add("hidden");
    }, 380);
  }

  function closeAllModals() {
    document.querySelectorAll(".subview.is-open").forEach((m) => m.classList.remove("is-open"));
    closeControlCenter();
    closeHomeSheet();
  }

  function formatClockDisplay(now = new Date(), use24Hour = false) {
    const h24 = now.getHours();
    const mm = String(now.getMinutes()).padStart(2, "0");

    if (use24Hour) {
      const hh = String(h24).padStart(2, "0");
      return {
        hourPart: hh,
        minutePart: mm,
        period: "",
        fullStr: `${hh}:${mm}`
      };
    }

    const period = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const h12Str = String(h12);
    return {
      hourPart: h12Str,
      minutePart: mm,
      period,
      fullStr: `${h12Str}:${mm} ${period}`
    };
  }

  function format12hAlarm(hhmm, use24Hour = false) {
    const [hStr, mStr] = String(hhmm || "07:00").split(":");
    const h24 = Number(hStr);
    const mm = String(Number(mStr) || 0).padStart(2, "0");
    if (Number.isNaN(h24)) return hhmm;
    if (use24Hour) {
      return `${String(h24).padStart(2, "0")}:${mm}`;
    }
    const suffix = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${mm} ${suffix}`;
  }

  function formatGlassLabel(val) {
    const n = Number(val ?? 35);
    if (n <= 20) return `${n}% · Transparente`;
    if (n >= 75) return `${n}% · Más sólido`;
    return `${n}% · Equilibrado`;
  }

  function getGreetingPrefix(hour) {
    if (hour < 12) return "BUENOS DÍAS,";
    if (hour < 19) return "BUENAS TARDES,";
    return "BUENAS NOCHES,";
  }

  function syncVerticalPillFill(fillId, pct) {
    const el = $(fillId);
    if (!el) return;
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    el.style.height = `${clamped}%`;
  }

  function applyDisplaySettings(store) {
    const prefs = store.getPrefs();
    const themeMode = ["light", "dark", "auto"].includes(prefs.themeMode)
      ? prefs.themeMode
      : (prefs.darkMode ? "dark" : "light");
    const isDark = themeMode === "auto"
      ? Boolean(colorSchemeQuery?.matches)
      : themeMode === "dark";
    document.body.classList.toggle("theme-dark", isDark);
    document.body.classList.toggle("theme-light", !isDark);
    document.body.classList.toggle("night-mode", Boolean(prefs.nightMode));

    const bOverlay = $("brightness-overlay");
    if (bOverlay) {
      const sleepDisplayActive = $("view-face")?.classList.contains("is-sleep-idle");
      bOverlay.style.opacity = sleepDisplayActive
        ? "0.78"
        : String(((100 - prefs.brightness) / 100) * 0.78);
    }
    const scrimEl = $("bg-scrim");
    if (scrimEl) {
      scrimEl.style.background = `rgba(5, 8, 16, ${prefs.scrim / 100})`;
    }

    const glassVal = Number(prefs.glassOpacity ?? 35);
    const glassBlur = Number(prefs.glassBlur ?? 18);
    if (window.KronoLiquidGlass && typeof window.KronoLiquidGlass.setOpacity === "function") {
      window.KronoLiquidGlass.setOpacity(glassVal);
    }
    if (window.KronoLiquidGlass && typeof window.KronoLiquidGlass.setBlur === "function") {
      window.KronoLiquidGlass.setBlur(glassBlur);
    }

    if ($("set-brightness")) $("set-brightness").value = prefs.brightness;
    if ($("cc-brightness")) $("cc-brightness").value = prefs.brightness;
    if ($("set-brightness-val")) $("set-brightness-val").textContent = `${prefs.brightness}%`;

    const brightPct = ((Number(prefs.brightness) - 25) / 75) * 100;
    syncVerticalPillFill("cc-brightness-fill", brightPct);

    if ($("set-scrim")) $("set-scrim").value = prefs.scrim;
    if ($("set-scrim-val")) $("set-scrim-val").textContent = `${prefs.scrim}%`;

    if ($("set-glass-tint")) $("set-glass-tint").value = glassVal;
    if ($("cc-glass-tint")) $("cc-glass-tint").value = glassVal;
    if ($("set-glass-tint-val")) $("set-glass-tint-val").textContent = formatGlassLabel(glassVal);
    if ($("set-glass-blur")) $("set-glass-blur").value = glassBlur;
    if ($("set-glass-blur-val")) $("set-glass-blur-val").textContent = `${glassBlur} px`;
    syncVerticalPillFill("cc-glass-fill", glassVal);

    const cleanName = prefs.userName || "Usuario";
    const parts = cleanName.trim().split(/\s+/);
    const initials = parts.length > 1 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : cleanName.slice(0, 2).toUpperCase();

    if ($("set-username")) $("set-username").value = cleanName;
    if ($("dash-user-name")) $("dash-user-name").textContent = cleanName;
    if ($("home-user-name")) $("home-user-name").textContent = cleanName;
    if ($("home-user-avatar")) $("home-user-avatar").textContent = initials;
    if ($("cc-user-name")) $("cc-user-name").textContent = cleanName[0] + cleanName.slice(1).toLowerCase();
    if ($("cc-user-avatar")) $("cc-user-avatar").textContent = initials;
    if ($("settings-profile-name")) $("settings-profile-name").textContent = cleanName;
    if ($("settings-home-name")) $("settings-home-name").textContent = cleanName;
    const profilePhoto = loadProfilePhoto();
    [
      $("home-user-avatar"),
      $("cc-user-avatar"),
      $("settings-profile-avatar"),
      $("settings-home-avatar")
    ].forEach((avatar) => {
      if (!avatar) return;
      avatar.classList.toggle("has-profile-photo", Boolean(profilePhoto));
      if (profilePhoto) avatar.style.backgroundImage = `url("${profilePhoto}")`;
      else avatar.style.removeProperty("background-image");
    });
    if ($("home-user-avatar")) {
      $("home-user-avatar").setAttribute("aria-label", profilePhoto ? `Foto de perfil de ${cleanName}` : `Perfil de ${cleanName}`);
    }
    if ($("profile-photo-choose")) {
      $("profile-photo-choose").textContent = profilePhoto ? "Cambiar foto" : "Elegir foto";
    }
    if ($("profile-photo-remove")) {
      $("profile-photo-remove").classList.toggle("hidden", !profilePhoto);
    }
    ["settings-profile-avatar", "settings-home-avatar"].forEach((id) => {
      const settingsAvatar = $(id);
      if (settingsAvatar?.querySelector("span")) {
        settingsAvatar.querySelector("span").textContent = initials.slice(0, 1);
      }
    });

    if ($("set-todoist-token") && document.activeElement !== $("set-todoist-token")) {
      $("set-todoist-token").value = prefs.todoistToken || "";
    }

    if ($("set-24hour-switch")) $("set-24hour-switch").checked = Boolean(prefs.use24Hour);
    if ($("set-wakelock")) $("set-wakelock").checked = Boolean(prefs.keepScreenAwake);
    if ($("set-nightmode-switch")) $("set-nightmode-switch").checked = Boolean(prefs.nightMode);

    document.querySelectorAll("#modal-settings [data-theme-mode]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.themeMode === themeMode));
    });
    if ($("cc-dark-btn")) $("cc-dark-btn").classList.toggle("is-on", isDark);
    if ($("cc-night-btn")) $("cc-night-btn").classList.toggle("is-on", Boolean(prefs.nightMode));
    if ($("cc-awake-btn")) $("cc-awake-btn").classList.toggle("is-on", Boolean(prefs.keepScreenAwake));
    if ($("settings-active-face")) {
      const style = String(prefs.faceStyle || "glass");
      const label = style.includes("weather") ? "Clima"
        : style.includes("analog") ? "Analógica"
          : style.includes("minimal") ? "Minimalista"
            : style === "glass" || style === "digital" ? "Digital" : style;
      $("settings-active-face").textContent = label;
    }
  }

  function showSettingsPage(pageId) {
    const page = settingsPageTitles[pageId] ? pageId : "home";
    const settingsView = $("modal-settings");
    if (settingsView) {
      settingsView.classList.toggle("is-settings-detail", page !== "home");
      settingsView.classList.toggle("is-settings-profile", page === "profile");
      settingsView.classList.toggle("is-settings-crystal", page === "appearance");
    }
    document.querySelectorAll("#modal-settings [data-settings-page]").forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.settingsPage === page);
    });
    const backButton = $("settings-back-btn");
    if (backButton) backButton.classList.toggle("hidden", page === "home");
    if ($("settings-header-title")) $("settings-header-title").textContent = settingsPageTitles[page];
  }

  async function syncWakeLock(store) {
    const prefs = store.getPrefs();
    if (!("wakeLock" in navigator)) return;
    try {
      const shouldKeepAwake = prefs.keepScreenAwake || prefs.sleepModeActive;
      if (shouldKeepAwake && !wakeLockSentinel) {
        wakeLockSentinel = await navigator.wakeLock.request("screen");
      } else if (!shouldKeepAwake && wakeLockSentinel) {
        await wakeLockSentinel.release();
        wakeLockSentinel = null;
      }
    } catch (err) {
      console.warn("[KronoSystem:wake-lock]", err);
    }
  }

  function updateClockAndDate(store) {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    const use24Hour = Boolean(store?.getPrefs?.().use24Hour);
    const fmt = formatClockDisplay(now, use24Hour);

    if ($("clock-hour")) $("clock-hour").textContent = fmt.hourPart;
    if ($("clock-minutes")) $("clock-minutes").textContent = `:${fmt.minutePart}`;
    if ($("clock-full-glass")) {
      $("clock-full-glass").textContent = use24Hour ? fmt.fullStr : `${fmt.hourPart}:${fmt.minutePart}`;
    }
    if ($("wf-clock")) $("wf-clock").textContent = fmt.fullStr;
    if ($("mini-digital-time")) $("mini-digital-time").textContent = fmt.fullStr;
    if ($("home-greeting-prefix")) $("home-greeting-prefix").textContent = getGreetingPrefix(h);

    if ($("cc-date-label")) {
      $("cc-date-label").textContent = `${DAYS_LONG[now.getDay()]}, ${MONTHS_SHORT[now.getMonth()]} ${now.getDate()}`;
    }
    if ($("cc-time-label")) {
      $("cc-time-label").textContent = fmt.fullStr;
    }

    [
      "editor-app-clock",
      "alarms-app-clock",
      "dash-clock",
      "reminders-app-clock",
      "timer-app-clock",
      "settings-app-clock",
      "weather-app-clock"
    ].forEach((id) => {
      if ($(id)) $(id).textContent = fmt.fullStr;
    });

    if ($("face-date-badge")) {
      $("face-date-badge").textContent = `${DAYS_SHORT[now.getDay()]} ${now.getDate()} ${MONTHS_SHORT[now.getMonth()]}`;
    }
    if ($("home-cal-dayname")) $("home-cal-dayname").textContent = DAYS_SHORT[now.getDay()];
    if ($("home-cal-daynum")) $("home-cal-daynum").textContent = String(now.getDate());

    const secDeg = s * 6;
    const minDeg = m * 6 + s * 0.1;
    const hourDeg = ((h % 12) + m / 60) * 30;

    ["big", "mini"].forEach((prefix) => {
      const hEl = $(`${prefix}-hand-hour`);
      const mEl = $(`${prefix}-hand-min`);
      const sEl = $(`${prefix}-hand-sec`);
      if (hEl) hEl.style.transform = `rotate(${hourDeg}deg)`;
      if (mEl) mEl.style.transform = `rotate(${minDeg}deg)`;
      if (sEl) sEl.style.transform = `rotate(${secDeg}deg)`;
    });

    emit("clock:tick", { now, hh: fmt.hourPart, mm: fmt.minutePart, s, timeStr: fmt.fullStr, use24Hour });
  }

  function bindGlobalShell(store) {
    if (colorSchemeQuery) {
      const onColorSchemeChange = () => {
        if (store.getPrefs().themeMode === "auto") applyDisplaySettings(store);
      };
      if (typeof colorSchemeQuery.addEventListener === "function") {
        colorSchemeQuery.addEventListener("change", onColorSchemeChange);
      } else {
        colorSchemeQuery.addListener(onColorSchemeChange);
      }
    }

    document.querySelectorAll("[data-open-modal]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-no-modal]")) return;
        const targetModal = el.getAttribute("data-open-modal");
        closeControlCenter();
        openModal(targetModal);
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", () => closeModal(el.getAttribute("data-close-modal")));
    });

    if ($("cc-handle")) {
      $("cc-handle").addEventListener("click", openControlCenter);
    }
    if ($("cc-close")) {
      $("cc-close").addEventListener("click", closeControlCenter);
    }
    if ($("control-center")) {
      $("control-center").addEventListener("click", (e) => {
        if (e.target === $("control-center")) closeControlCenter();
      });
    }

    if ($("home-handle")) {
      $("home-handle").addEventListener("click", openHomeSheet);
    }
    if ($("home-sheet-close-bar")) {
      $("home-sheet-close-bar").addEventListener("click", closeHomeSheet);
    }
    if ($("home-sheet")) {
      $("home-sheet").addEventListener("click", (e) => {
        if (e.target === $("home-sheet")) closeHomeSheet();
      });

      let sheetStartY = null;
      $("home-sheet").addEventListener("pointerdown", (e) => {
        const scrollEl = $("home-sheet-scroll");
        if (!scrollEl || scrollEl.scrollTop <= 2) {
          sheetStartY = e.clientY;
        } else {
          sheetStartY = null;
        }
      }, { passive: true });

      $("home-sheet").addEventListener("pointermove", (e) => {
        if (sheetStartY === null) return;
        if (e.clientY - sheetStartY > 90) {
          sheetStartY = null;
          closeHomeSheet();
        }
      }, { passive: true });

      $("home-sheet").addEventListener("pointerup", () => {
        sheetStartY = null;
      }, { passive: true });
    }

    let edgeStartY = null;
    let edgeOrigin = null;
    let edgeTriggered = false;

    document.addEventListener("pointerdown", (e) => {
      if (e.clientY <= 52) {
        edgeStartY = e.clientY;
        edgeOrigin = "top";
        edgeTriggered = false;
      } else if (e.clientY >= window.innerHeight - 64) {
        edgeStartY = e.clientY;
        edgeOrigin = "bottom";
        edgeTriggered = false;
      } else {
        edgeStartY = null;
        edgeOrigin = null;
      }
    }, { passive: true });

    document.addEventListener("pointermove", (e) => {
      if (edgeStartY === null || edgeTriggered) return;
      const dy = e.clientY - edgeStartY;
      if (edgeOrigin === "top" && dy > 56) {
        edgeTriggered = true;
        openControlCenter();
      } else if (edgeOrigin === "bottom" && dy < -56) {
        edgeTriggered = true;
        openHomeSheet();
      }
    }, { passive: true });

    document.addEventListener("pointerup", () => {
      edgeStartY = null;
      edgeOrigin = null;
      edgeTriggered = false;
    }, { passive: true });

    if ($("cc-dark-btn")) {
      $("cc-dark-btn").addEventListener("click", () => {
        const themeMode = document.body.classList.contains("theme-dark") ? "light" : "dark";
        store.setPref("themeMode", themeMode);
        store.setPref("darkMode", themeMode === "dark");
        applyDisplaySettings(store);
      });
    }
    if ($("cc-night-btn")) {
      $("cc-night-btn").addEventListener("click", () => {
        store.setPref("nightMode", !store.getPrefs().nightMode);
        applyDisplaySettings(store);
      });
    }
    if ($("cc-awake-btn")) {
      $("cc-awake-btn").addEventListener("click", () => {
        store.setPref("keepScreenAwake", !store.getPrefs().keepScreenAwake);
        applyDisplaySettings(store);
        syncWakeLock(store);
      });
    }
    if ($("cc-fullscreen-btn")) {
      $("cc-fullscreen-btn").addEventListener("click", async () => {
        try {
          if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
            $("cc-fullscreen-btn").classList.add("is-on");
          } else {
            await document.exitFullscreen();
            $("cc-fullscreen-btn").classList.remove("is-on");
          }
        } catch (_) {}
      });
    }
    if ($("cc-sync-todoist-btn")) {
      $("cc-sync-todoist-btn").addEventListener("click", () => {
        emit("todoist:sync-requested");
      });
    }

    const onBrightnessInput = (val) => {
      store.setPref("brightness", Number(val));
      applyDisplaySettings(store);
    };
    if ($("set-brightness")) $("set-brightness").addEventListener("input", (e) => onBrightnessInput(e.target.value));
    if ($("cc-brightness")) $("cc-brightness").addEventListener("input", (e) => onBrightnessInput(e.target.value));

    const onGlassTintInput = (val) => {
      store.setPref("glassOpacity", Number(val));
      applyDisplaySettings(store);
    };
    if ($("set-glass-tint")) $("set-glass-tint").addEventListener("input", (e) => onGlassTintInput(e.target.value));
    if ($("cc-glass-tint")) $("cc-glass-tint").addEventListener("input", (e) => onGlassTintInput(e.target.value));

    if ($("set-glass-blur")) {
      $("set-glass-blur").addEventListener("input", (e) => {
        store.setPref("glassBlur", Number(e.target.value));
        applyDisplaySettings(store);
      });
    }

    if ($("set-scrim")) {
      $("set-scrim").addEventListener("input", (e) => {
        store.setPref("scrim", Number(e.target.value));
        applyDisplaySettings(store);
      });
    }

    if ($("set-24hour-switch")) {
      $("set-24hour-switch").addEventListener("change", (e) => {
        store.setPref("use24Hour", e.target.checked);
        applyDisplaySettings(store);
        updateClockAndDate(store);
        emit("prefs:changed", store.getPrefs());
      });
    }

    document.querySelectorAll("#modal-settings [data-theme-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        const themeMode = button.dataset.themeMode;
        store.setPref("themeMode", themeMode);
        store.setPref("darkMode", themeMode === "dark"
          || (themeMode === "auto" && Boolean(colorSchemeQuery?.matches)));
        applyDisplaySettings(store);
      });
    });

    if ($("set-nightmode-switch")) {
      $("set-nightmode-switch").addEventListener("change", (e) => {
        store.setPref("nightMode", e.target.checked);
        applyDisplaySettings(store);
      });
    }

    if ($("set-username")) {
      $("set-username").addEventListener("input", (e) => {
        store.setPref("userName", e.target.value.trim().toUpperCase() || "Usuario");
        applyDisplaySettings(store);
      });
    }

    const profilePhotoInput = $("profile-photo-input");
    const profilePhotoStatus = $("profile-photo-status");
    $("profile-photo-choose")?.addEventListener("click", () => profilePhotoInput?.click());
    profilePhotoInput?.addEventListener("change", async (event) => {
      const input = event.currentTarget;
      const file = input.files && input.files[0];
      if (!file) return;
      if (profilePhotoStatus) profilePhotoStatus.textContent = "Procesando foto...";
      try {
        const photoData = await optimizeProfilePhoto(file);
        localStorage.setItem(PROFILE_PHOTO_STORAGE_KEY, photoData);
        profilePhotoCache = photoData;
        applyDisplaySettings(store);
        if (profilePhotoStatus) profilePhotoStatus.textContent = "Guardada solo en este dispositivo.";
      } catch (error) {
        console.error("[KronoSystem:profile-photo:save]", error);
        if (profilePhotoStatus) {
          profilePhotoStatus.textContent = error instanceof Error
            ? error.message
            : "No se pudo guardar la foto localmente.";
        }
      } finally {
        input.value = "";
      }
    });
    $("profile-photo-remove")?.addEventListener("click", () => {
      try {
        localStorage.removeItem(PROFILE_PHOTO_STORAGE_KEY);
        profilePhotoCache = "";
        applyDisplaySettings(store);
        if (profilePhotoStatus) profilePhotoStatus.textContent = "Foto eliminada de este dispositivo.";
      } catch (error) {
        console.error("[KronoSystem:profile-photo:remove]", error);
        if (profilePhotoStatus) profilePhotoStatus.textContent = "No se pudo quitar la foto del almacenamiento local.";
      }
    });

    if ($("btn-save-todoist-token")) {
      $("btn-save-todoist-token").addEventListener("click", () => {
        const raw = ($("set-todoist-token")?.value || "").trim();
        store.setPref("todoistToken", raw);
        emit("todoist:token-updated", raw);
      });
    }

    if ($("set-wakelock")) {
      $("set-wakelock").addEventListener("change", (e) => {
        store.setPref("keepScreenAwake", e.target.checked);
        applyDisplaySettings(store);
        syncWakeLock(store);
      });
    }

    if ($("settings-search-input")) {
      $("settings-search-input").addEventListener("input", (e) => {
        const normalize = (text) => String(text).toLocaleLowerCase("es")
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const q = normalize(e.target.value || "").trim();
        let visibleCount = 0;
        document.querySelectorAll("#settings-home-panel [data-settings-open]").forEach((card) => {
          const searchText = normalize(`${card.dataset.settingsSearch || ""} ${card.textContent || ""}`);
          const matches = !q || searchText.includes(q);
          card.classList.toggle("hidden", !matches);
          if (matches) visibleCount += 1;
        });
        if ($("settings-search-empty")) $("settings-search-empty").classList.toggle("hidden", visibleCount > 0);
      });
    }

    document.querySelectorAll("#settings-home-panel [data-settings-open]").forEach((card) => {
      card.addEventListener("click", () => showSettingsPage(card.dataset.settingsOpen));
    });
    if ($("settings-back-btn")) {
      $("settings-back-btn").addEventListener("click", () => showSettingsPage("home"));
    }

    if ($("btn-reset-all")) {
      $("btn-reset-all").addEventListener("click", () => {
        store.resetPrefs();
        applyDisplaySettings(store);
        updateClockAndDate(store);
        emit("system:reset");
        closeAllModals();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });
  }

  function boot() {
    if (hasBooted) return;
    hasBooted = true;

    const store = window.KronoStore;
    if (!store) return;

    store.loadPrefs();
    store.loadAlarms();

    const ctx = {
      $,
      store,
      system: {
        on,
        emit,
        openModal,
        closeModal,
        openControlCenter,
        closeControlCenter,
        openHomeSheet,
        closeHomeSheet,
        closeAllModals,
        formatClockDisplay,
        format12hAlarm,
        syncWakeLock: () => syncWakeLock(store),
        applyDisplaySettings: () => applyDisplaySettings(store),
        toggleWakeLock: () => {
          store.setPref("keepScreenAwake", !store.getPrefs().keepScreenAwake);
          applyDisplaySettings(store);
          syncWakeLock(store);
        }
      }
    };

    applyDisplaySettings(store);
    bindGlobalShell(store);
    apps.forEach((app) => {
      try {
        app.init(ctx);
      } catch (err) {
        console.error(`[KronoSystem:init:${app.name}]`, err);
      }
    });

    updateClockAndDate(store);
    setInterval(() => updateClockAndDate(store), 1000);
    syncWakeLock(store);
  }

  window.KronoSystem = {
    $,
    on,
    emit,
    registerApp,
    openModal,
    closeModal,
    openControlCenter,
    closeControlCenter,
    openHomeSheet,
    closeHomeSheet,
    closeAllModals,
    formatClockDisplay,
    format12hAlarm,
    boot
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();