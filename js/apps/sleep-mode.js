(function () {
  "use strict";

  const IDLE_OPTIONS = [15, 30, 60, 300];
  const RED_STAGE_LEAD_SECONDS = 10;
  const FOCUS_MODES = [
    { id: "off", label: "Enfoque", description: "Sin modo activo", icon: "◌" },
    { id: "do-not-disturb", label: "No molestar", description: "Perfil de concentración", icon: "☾" },
    { id: "personal", label: "Personal", description: "Tiempo personal", icon: "♙" },
    { id: "sleep", label: "Sueño", description: "Carátula roja y tenue al reposar", icon: "🛏" },
    { id: "reduced-interruptions", label: "Menos interrupciones", description: "Perfil de concentración", icon: "✳" },
    { id: "work", label: "Trabajo", description: "Enfoque en tus tareas", icon: "▣" }
  ];

  window.KronoSystem.registerApp({
    name: "sleep-mode",
    init({ $, store, system }) {
      const viewFace = $("view-face");
      const focusMenu = $("cc-focus-menu");
      const focusToggle = $("cc-focus-toggle");
      let redTimer = null;
      let idleTimer = null;
      const savedPrefs = store.getPrefs();
      let focusMode = savedPrefs.sleepModeActive
        ? "sleep"
        : (FOCUS_MODES.some((mode) => mode.id === savedPrefs.focusMode) ? savedPrefs.focusMode : "off");
      let active = focusMode === "sleep";

      if (savedPrefs.focusMode !== focusMode) store.setPref("focusMode", focusMode);
      if (savedPrefs.sleepModeActive !== active) store.setPref("sleepModeActive", active);

      function isFaceForeground() {
        return Boolean(
          viewFace &&
          viewFace.classList.contains("is-active") &&
          !document.querySelector(".subview.is-open") &&
          !$("home-sheet")?.classList.contains("is-open") &&
          !$("control-center")?.classList.contains("is-open")
        );
      }

      function getIdleSeconds() {
        const seconds = Number(store.getPrefs().sleepIdleSeconds);
        return IDLE_OPTIONS.includes(seconds) ? seconds : 30;
      }

      function updateControls() {
        const prefs = store.getPrefs();
        const manualSwitch = $("set-sleep-manual-switch");
        const scheduleSwitch = $("set-sleep-schedule-switch");
        const timeInput = $("set-sleep-time");
        const delaySelect = $("set-sleep-idle-seconds");
        const modeState = $("sleep-mode-state");
        const modeSummary = $("sleep-mode-summary");
        const nowButton = $("sleep-now-btn");
        const focusTitle = $("cc-focus-title");
        const focusSubtitle = $("cc-focus-subtitle");
        const focusIcon = $("cc-focus-icon");
        const currentMode = FOCUS_MODES.find((mode) => mode.id === focusMode) || FOCUS_MODES[0];
        const dimSeconds = getIdleSeconds();
        const redSeconds = Math.max(0, dimSeconds - RED_STAGE_LEAD_SECONDS);

        if (manualSwitch) manualSwitch.checked = active;
        if (scheduleSwitch) scheduleSwitch.checked = Boolean(prefs.sleepScheduleEnabled);
        if (timeInput) timeInput.value = prefs.sleepScheduleTime || "22:00";
        if (delaySelect) delaySelect.value = String(getIdleSeconds());
        if (modeState) modeState.textContent = active ? "Modo activo" : "Desactivado";
        if (modeSummary) {
          modeSummary.textContent = active
            ? `Roja a los ${redSeconds} s; brillo bajo a los ${dimSeconds} s`
            : "Solo afecta a las carátulas";
        }
        if (nowButton) {
          nowButton.textContent = active ? "DESACTIVAR" : "ACTIVAR";
          nowButton.setAttribute("aria-pressed", String(active));
        }
        if (focusToggle) {
          focusToggle.classList.toggle("is-active", focusMode !== "off");
          focusToggle.setAttribute("aria-pressed", String(focusMode !== "off"));
        }
        if (focusTitle) focusTitle.textContent = currentMode.id === "off" ? "Enfoque" : currentMode.label;
        if (focusSubtitle) focusSubtitle.textContent = currentMode.description;
        if (focusIcon) focusIcon.textContent = currentMode.icon;
        document.querySelectorAll("#cc-focus-menu [data-focus-mode]").forEach((button) => {
          const isSelected = button.dataset.focusMode === focusMode;
          button.classList.toggle("is-active", isSelected);
          button.setAttribute("aria-pressed", String(isSelected));
        });
      }

      function stopIdleTimer() {
        if (redTimer !== null) {
          clearTimeout(redTimer);
          redTimer = null;
        }
        if (idleTimer !== null) {
          clearTimeout(idleTimer);
          idleTimer = null;
        }
      }

      function clearSleepDisplay() {
        if (!viewFace) return;
        const wasSleeping = viewFace.classList.contains("is-sleep-red")
          || viewFace.classList.contains("is-sleep-idle");
        viewFace.classList.remove("is-sleep-red", "is-sleep-idle");
        document.body.classList.remove("is-sleep-face");
        if (wasSleeping) {
          system.applyDisplaySettings();
        }
      }

      function setFocusMenuOpen(isOpen) {
        if (!focusMenu || !focusToggle) return;
        if (isOpen) focusMenu.querySelector(".cc-focus-sheet")?.scrollTo(0, 0);
        focusMenu.classList.toggle("hidden", !isOpen);
        focusToggle.setAttribute("aria-expanded", String(isOpen));
      }

      function showSleepRed() {
        if (!active || !isFaceForeground() || !viewFace) return;
        viewFace.classList.add("is-sleep-red");
        document.body.classList.add("is-sleep-face");
      }

      function showSleepDisplay() {
        if (!active || !isFaceForeground() || !viewFace) return;
        showSleepRed();
        viewFace.classList.add("is-sleep-idle");
        system.applyDisplaySettings();
      }

      function armIdleTimer() {
        stopIdleTimer();
        if (!viewFace) return;
        clearSleepDisplay();
        if (!active || !isFaceForeground()) return;
        const dimSeconds = getIdleSeconds();
        const redSeconds = Math.max(0, dimSeconds - RED_STAGE_LEAD_SECONDS);
        redTimer = setTimeout(showSleepRed, redSeconds * 1000);
        idleTimer = setTimeout(showSleepDisplay, dimSeconds * 1000);
      }

      function setFocusMode(nextMode, toggleCurrent = true) {
        const validMode = FOCUS_MODES.some((mode) => mode.id === nextMode);
        const requestedMode = validMode ? nextMode : "off";
        focusMode = toggleCurrent && requestedMode !== "off" && requestedMode === focusMode
          ? "off"
          : requestedMode;
        active = focusMode === "sleep";
        store.setPref("focusMode", focusMode);
        store.setPref("sleepModeActive", active);
        system.syncWakeLock();
        updateControls();
        if (active) {
          armIdleTimer();
        } else {
          stopIdleTimer();
          clearSleepDisplay();
        }
        setFocusMenuOpen(false);
      }

      function localDayKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      }

      function checkSchedule(now = new Date()) {
        const prefs = store.getPrefs();
        if (!prefs.sleepScheduleEnabled || !/^\d{2}:\d{2}$/.test(prefs.sleepScheduleTime || "")) return;

        const today = localDayKey(now);
        if (prefs.sleepScheduleLastDay === today) return;
        const [hour, minute] = prefs.sleepScheduleTime.split(":").map(Number);
        if (now.getHours() * 60 + now.getMinutes() < hour * 60 + minute) return;

        store.setPref("sleepScheduleLastDay", today);
        setFocusMode("sleep", false);
      }

      function handleFaceActivity(event) {
        if (!isFaceForeground()) return;
        const wasSleeping = viewFace.classList.contains("is-sleep-red");
        armIdleTimer();
        if (wasSleeping && (event?.type === "pointerdown" || event?.type === "keydown")) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }

      const manualSwitch = $("set-sleep-manual-switch");
      manualSwitch?.addEventListener("change", (event) => {
        setFocusMode(event.currentTarget.checked ? "sleep" : "off", false);
      });

      const scheduleSwitch = $("set-sleep-schedule-switch");
      scheduleSwitch?.addEventListener("change", (event) => {
        store.setPref("sleepScheduleEnabled", event.currentTarget.checked);
        updateControls();
        checkSchedule();
      });

      $("set-sleep-time")?.addEventListener("change", (event) => {
        store.setPref("sleepScheduleTime", event.currentTarget.value || "22:00");
        checkSchedule();
      });

      $("set-sleep-idle-seconds")?.addEventListener("change", (event) => {
        const next = Number(event.currentTarget.value);
        store.setPref("sleepIdleSeconds", IDLE_OPTIONS.includes(next) ? next : 30);
        updateControls();
        armIdleTimer();
      });

      $("sleep-now-btn")?.addEventListener("click", () => {
        const nextActive = !active;
        setFocusMode(nextActive ? "sleep" : "off", false);
        if (nextActive) system.closeModal("modal-alarms");
      });
      focusToggle?.addEventListener("click", () => {
        setFocusMenuOpen(focusMenu?.classList.contains("hidden"));
      });
      $("cc-focus-close")?.addEventListener("click", () => setFocusMenuOpen(false));
      focusMenu?.addEventListener("click", (event) => {
        if (event.target === focusMenu) setFocusMenuOpen(false);
      });
      document.querySelectorAll("#cc-focus-menu [data-focus-mode]").forEach((button) => {
        button.addEventListener("click", () => setFocusMode(button.dataset.focusMode));
      });
      $("cc-close")?.addEventListener("click", () => setFocusMenuOpen(false));
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") setFocusMenuOpen(false);
      });

      viewFace?.addEventListener("pointerdown", handleFaceActivity, true);
      viewFace?.addEventListener("pointermove", handleFaceActivity, { passive: true });
      viewFace?.addEventListener("wheel", handleFaceActivity, { passive: true });
      document.addEventListener("keydown", handleFaceActivity, true);

      const foregroundObserver = new MutationObserver(armIdleTimer);
      document.querySelectorAll(".subview, #home-sheet, #control-center").forEach((element) => {
        foregroundObserver.observe(element, { attributes: true, attributeFilter: ["class"] });
      });

      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") handleFaceActivity();
        else stopIdleTimer();
      });

      system.on("clock:tick", ({ now }) => {
        checkSchedule(now);
      });
      system.on("system:reset", () => {
        focusMode = "off";
        active = false;
        system.syncWakeLock();
        stopIdleTimer();
        clearSleepDisplay();
        setFocusMenuOpen(false);
        updateControls();
      });

      updateControls();
      checkSchedule();
      armIdleTimer();
    }
  });
})();
