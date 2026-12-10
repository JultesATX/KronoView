(function () {
  "use strict";

  const DEFAULT_ALARMS = [];

  const DEFAULT_TIMERS = [];

  const RECENT_TIMERS = [];

  const WORLD_CITIES = [
    { id: "los-angeles", name: "Los Ángeles", tz: "America/Los_Angeles" },
    { id: "new-york", name: "Nueva York", tz: "America/New_York" },
    { id: "london", name: "Londres", tz: "Europe/London" },
    { id: "tokyo", name: "Tokio", tz: "Asia/Tokyo" },
    { id: "sydney", name: "Sídney", tz: "Australia/Sydney" },
    { id: "singapore", name: "Singapur", tz: "Asia/Singapore" },
    { id: "madrid", name: "Madrid", tz: "Europe/Madrid" },
    { id: "mexico-city", name: "Ciudad de México", tz: "America/Mexico_City" },
    { id: "bogota", name: "Bogotá", tz: "America/Bogota" },
    { id: "buenos-aires", name: "Buenos Aires", tz: "America/Argentina/Buenos_Aires" },
    { id: "paris", name: "París", tz: "Europe/Paris" },
    { id: "berlin", name: "Berlín", tz: "Europe/Berlin" },
    { id: "seoul", name: "Seúl", tz: "Asia/Seoul" },
    { id: "dubai", name: "Dubái", tz: "Asia/Dubai" },
    { id: "toronto", name: "Toronto", tz: "America/Toronto" },
    { id: "lima", name: "Lima", tz: "America/Lima" },
    { id: "santiago", name: "Santiago", tz: "America/Santiago" },
    { id: "chicago", name: "Chicago", tz: "America/Chicago" }
  ];

  const SECTION_TITLES = {
    alarms: "Alarmas",
    stopwatch: "Cronómetro",
    timers: "Temporizadores",
    world: "Reloj Mundial"
  };

  function fmtHMS(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function fmtStopwatch(ms) {
    const safe = Math.max(0, ms);
    const totalCs = Math.floor(safe / 10);
    const cs = totalCs % 100;
    const totalSec = Math.floor(totalCs / 100);
    const secs = totalSec % 60;
    const mins = Math.floor(totalSec / 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  }

  function initAlarmsModule({ $, store, system }) {
    let snoozeUntilStr = null;
    let lastTriggeredMinute = null;
    let toastTimer = null;

    function is24Hour() {
      return Boolean(store.getPrefs().use24Hour);
    }

    function showToast(msg) {
      const toast = $("clock-toast");
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.remove("hidden");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.add("hidden"), 2200);
    }

    function ensureSeedAlarms() {
      const current = store.getAlarms();
      if (!Array.isArray(current)) {
        store.setAlarms([]);
      }
    }

    function updateAlarmIndicators(now = new Date()) {
      const alarms = store.getAlarms();
      const enabledAlarms = alarms.filter((a) => a.enabled).sort((a, b) => a.time.localeCompare(b.time));
      const pill = $("face-alarm-pill");
      const pillText = $("face-alarm-time-text");

      if (!enabledAlarms.length && !snoozeUntilStr) {
        if (pill) pill.classList.add("hidden");
        return;
      }

      const nextTime = snoozeUntilStr || enabledAlarms[0].time;
      const formatted = system.format12hAlarm(nextTime, is24Hour());
      if (pill) pill.classList.remove("hidden");
      if (pillText) pillText.textContent = snoozeUntilStr ? `${formatted} · Pospuesta` : formatted;

      const curHM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      if (curHM === lastTriggeredMinute) return;

      if (snoozeUntilStr && curHM === snoozeUntilStr) {
        lastTriggeredMinute = curHM;
        snoozeUntilStr = null;
        showRingingAlarm({ time: curHM, label: "Alarma pospuesta" });
        return;
      }

      const match = enabledAlarms.find((a) => a.time === curHM);
      if (match) {
        lastTriggeredMinute = curHM;
        showRingingAlarm(match);
      }
    }

    function showRingingAlarm(alarm) {
      const overlay = $("alarm-ringing-overlay");
      if (!overlay) return;
      if ($("ringing-time")) $("ringing-time").textContent = system.format12hAlarm(alarm.time, is24Hour());
      if ($("ringing-label")) $("ringing-label").textContent = alarm.label || "Alarma";
      overlay.classList.remove("hidden");
    }

    function hideRingingAlarm() {
      const overlay = $("alarm-ringing-overlay");
      if (overlay) overlay.classList.add("hidden");
    }

    function renderAlarmsList() {
      const list = $("alarms-list");
      if (!list) return;
      const alarms = store.getAlarms();
      const use24 = is24Hour();
      list.innerHTML = "";

      if (!alarms.length) {
        const empty = document.createElement("li");
        empty.className = "clock-sleep-sub";
        empty.style.padding = "12px 4px";
        empty.textContent = "No hay alarmas configuradas. Pulsa + para agregar una.";
        list.appendChild(empty);
        return;
      }

      alarms.sort((a, b) => a.time.localeCompare(b.time));

      alarms.forEach((alarm, idx) => {
        const li = document.createElement("li");
        li.className = `alarm-item ${alarm.enabled ? "is-on" : "is-off"}`;
        li.innerHTML = `
          <div class="alarm-meta">
            <span class="alarm-time-big">${system.format12hAlarm(alarm.time, use24)}</span>
            <span class="alarm-label-text">${alarm.label || "Alarma"}</span>
          </div>
          <div class="alarm-actions">
            <input type="checkbox" class="ios-switch" ${alarm.enabled ? "checked" : ""} aria-label="Activar alarma" />
            <button type="button" class="alarm-del-btn" aria-label="Eliminar alarma">✕</button>
          </div>
        `;

        const toggleInput = li.querySelector("input[type='checkbox']");
        const delBtn = li.querySelector(".alarm-del-btn");

        toggleInput.addEventListener("change", () => {
          alarms[idx].enabled = toggleInput.checked;
          li.classList.toggle("is-on", toggleInput.checked);
          li.classList.toggle("is-off", !toggleInput.checked);
          store.saveAlarms();
          updateAlarmIndicators(new Date());
        });

        delBtn.addEventListener("click", () => {
          alarms.splice(idx, 1);
          store.saveAlarms();
          renderAlarmsList();
          updateAlarmIndicators(new Date());
        });

        list.appendChild(li);
      });
    }

    const form = $("alarm-form");
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const timeVal = $("alarm-time-input")?.value || "07:00";
        const labelVal = ($("alarm-label-input")?.value || "").trim() || "Alarma";
        const alarms = store.getAlarms();
        alarms.push({
          id: String(Date.now()),
          time: timeVal,
          label: labelVal,
          enabled: true
        });
        if ($("alarm-label-input")) $("alarm-label-input").value = "";
        form.classList.add("hidden");
        store.saveAlarms();
        renderAlarmsList();
        updateAlarmIndicators(new Date());
      });
    }

    if ($("btn-stop-alarm")) {
      $("btn-stop-alarm").addEventListener("click", () => {
        snoozeUntilStr = null;
        hideRingingAlarm();
        updateAlarmIndicators(new Date());
      });
    }

    if ($("btn-snooze-alarm")) {
      $("btn-snooze-alarm").addEventListener("click", () => {
        const d = new Date(Date.now() + 9 * 60 * 1000);
        snoozeUntilStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        hideRingingAlarm();
        updateAlarmIndicators(new Date());
      });
    }

    system.on("clock:tick", ({ now }) => updateAlarmIndicators(now));
    system.on("prefs:changed", () => {
      renderAlarmsList();
      updateAlarmIndicators(new Date());
    });
    system.on("system:reset", () => {
      snoozeUntilStr = null;
      lastTriggeredMinute = null;
      hideRingingAlarm();
      store.setAlarms([]);
      renderAlarmsList();
      updateAlarmIndicators(new Date());
    });

    ensureSeedAlarms();
    renderAlarmsList();
    updateAlarmIndicators(new Date());
  }

  function initStopwatchModule($) {
    let running = false;
    let startEpoch = 0;
    let accumulatedMs = 0;
    let lapStartMs = 0;
    let laps = [];
    let rafId = null;
    let mode = "digital";

    function currentElapsedMs() {
      if (!running) return accumulatedMs;
      return accumulatedMs + (performance.now() - startEpoch);
    }

    function drawAnalogDial(elapsedMs) {
      const canvas = $("sw-dial-canvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(cx, cy) - 12;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(20, 24, 34, 0.78)";
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 60; i++) {
        const angle = (i * Math.PI) / 30 - Math.PI / 2;
        const isMajor = i % 5 === 0;
        const inner = radius - (isMajor ? 14 : 7);
        ctx.strokeStyle = isMajor ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.32)";
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
        ctx.lineTo(cx + Math.cos(angle) * (radius - 2), cy + Math.sin(angle) * (radius - 2));
        ctx.stroke();
      }

      const secVal = (elapsedMs / 1000) % 60;
      const secAngle = (secVal * Math.PI) / 30 - Math.PI / 2;
      ctx.strokeStyle = "#ff9f0a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(secAngle) * 14, cy - Math.sin(secAngle) * 14);
      ctx.lineTo(cx + Math.cos(secAngle) * (radius - 18), cy + Math.sin(secAngle) * (radius - 18));
      ctx.stroke();

      ctx.fillStyle = "#ff9f0a";
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    function renderLaps(elapsedMs) {
      const list = $("sw-laps-list");
      if (!list) return;
      const activeLapMs = Math.max(0, elapsedMs - lapStartMs);
      const allLaps = [{ index: laps.length + 1, ms: activeLapMs, isLive: true }, ...laps.map((ms, i) => ({
        index: laps.length - i,
        ms,
        isLive: false
      }))];

      const completed = allLaps.filter((x) => !x.isLive);
      let fastestIdx = -1;
      let slowestIdx = -1;
      if (completed.length >= 3) {
        let minVal = Infinity;
        let maxVal = -Infinity;
        completed.forEach((item) => {
          if (item.ms < minVal) {
            minVal = item.ms;
            fastestIdx = item.index;
          }
          if (item.ms > maxVal) {
            maxVal = item.ms;
            slowestIdx = item.index;
          }
        });
      }

      list.classList.toggle("hidden", allLaps.length === 0 || (!running && accumulatedMs === 0 && laps.length === 0));
      list.innerHTML = allLaps
        .map((item) => {
          const cls =
            item.index === fastestIdx ? "is-fastest" : item.index === slowestIdx ? "is-slowest" : "";
          return `
            <li class="sw-lap-row ${cls}">
              <span>Vuelta ${item.index}</span>
              <span>${fmtStopwatch(item.ms)}</span>
            </li>`;
        })
        .join("");
    }

    function renderFrame() {
      const elapsed = currentElapsedMs();
      const text = fmtStopwatch(elapsed);
      if ($("sw-digital-face")) $("sw-digital-face").textContent = text;
      if ($("sw-analog-readout")) $("sw-analog-readout").textContent = text;
      if (mode === "analog") drawAnalogDial(elapsed);
      renderLaps(elapsed);

      const startBtn = $("sw-start-btn");
      const lapBtn = $("sw-lap-btn");
      if (startBtn) {
        startBtn.textContent = running ? "Detener" : "Iniciar";
        startBtn.classList.toggle("is-stop", running);
        startBtn.classList.toggle("is-start", !running);
      }
      if (lapBtn) {
        lapBtn.textContent = running ? "Vuelta" : "Restablecer";
        lapBtn.disabled = !running && elapsed === 0;
      }

      if (running) {
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    function setMode(nextMode) {
      mode = nextMode;
      if ($("sw-mode-digital")) $("sw-mode-digital").classList.toggle("is-accent", mode === "digital");
      if ($("sw-mode-analog")) $("sw-mode-analog").classList.toggle("is-accent", mode === "analog");
      if ($("sw-digital-face")) $("sw-digital-face").classList.toggle("hidden", mode !== "digital");
      if ($("sw-analog-face")) $("sw-analog-face").classList.toggle("hidden", mode !== "analog");
      renderFrame();
    }

    if ($("sw-mode-digital")) $("sw-mode-digital").addEventListener("click", () => setMode("digital"));
    if ($("sw-mode-analog")) $("sw-mode-analog").addEventListener("click", () => setMode("analog"));

    if ($("sw-start-btn")) {
      $("sw-start-btn").addEventListener("click", () => {
        if (running) {
          accumulatedMs = currentElapsedMs();
          running = false;
          if (rafId) cancelAnimationFrame(rafId);
        } else {
          startEpoch = performance.now();
          running = true;
          rafId = requestAnimationFrame(renderFrame);
        }
        renderFrame();
      });
    }

    if ($("sw-lap-btn")) {
      $("sw-lap-btn").addEventListener("click", () => {
        if (running) {
          const nowMs = currentElapsedMs();
          laps.push(Math.max(0, nowMs - lapStartMs));
          lapStartMs = nowMs;
          renderFrame();
        } else {
          running = false;
          accumulatedMs = 0;
          lapStartMs = 0;
          laps = [];
          if (rafId) cancelAnimationFrame(rafId);
          renderFrame();
        }
      });
    }

    renderFrame();
  }

  function initTimersTabModule($) {
    let timers = DEFAULT_TIMERS.map((t) => ({ ...t }));
    let recentTimers = RECENT_TIMERS.map((r) => ({ ...r }));

    function renderTimers() {
      const activeContainer = $("active-timers-list");
      const recentsContainer = $("recent-timers-list");

      if (activeContainer) {
        activeContainer.innerHTML = timers.length
          ? timers
              .map((t) => {
                const frac = t.totalSec > 0 ? Math.max(0, Math.min(1, t.remainingSec / t.totalSec)) : 0;
                const deg = Math.round(frac * 360);
                return `
                  <div class="timer-card-row" data-timer-id="${t.id}">
                    <div>
                      <div class="timer-row-time">${fmtHMS(t.remainingSec)}</div>
                      <div class="timer-row-label">${t.label}</div>
                    </div>
                    <div class="timer-row-actions" style="background: conic-gradient(#ff9f0a ${deg}deg, rgba(255,159,10,0.16) ${deg}deg); padding: 3px; border-radius: 999px;">
                      <div style="display:flex;gap:8px;background:rgba(12,16,26,0.92);padding:4px;border-radius:999px;">
                        <button type="button" class="timer-circle-action ${t.running ? "is-pause" : "is-play"}" data-t-toggle="${t.id}" aria-label="Pausar o reanudar">${t.running ? "❚❚" : "▶"}</button>
                        <button type="button" class="timer-circle-action is-cancel" data-t-del="${t.id}" aria-label="Eliminar temporizador">✕</button>
                      </div>
                    </div>
                  </div>`;
              })
              .join("")
          : `<div class="timer-row-label">No hay temporizadores activos. Pulsa + o elige uno reciente.</div>`;
      }

      if (recentsContainer) {
        recentsContainer.innerHTML = recentTimers.length
          ? recentTimers
              .map(
                (r, i) => `
                  <div class="recent-timer-row">
                    <div>
                      <div class="timer-row-time">${fmtHMS(r.seconds)}</div>
                      <div class="timer-row-label">${r.label}</div>
                    </div>
                    <div class="timer-row-actions">
                      <button type="button" class="timer-circle-action is-play" data-recent-idx="${i}" aria-label="Iniciar reciente">▶</button>
                      <button type="button" class="timer-circle-action is-cancel" data-recent-del="${i}" aria-label="Quitar reciente">✕</button>
                    </div>
                  </div>`
              )
              .join("")
          : `<div class="timer-row-label">No hay temporizadores recientes.</div>`;
      }
    }

    function addRunningTimer(label, totalSec) {
      timers.unshift({
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: label || "Temporizador",
        totalSec,
        remainingSec: totalSec,
        running: true
      });
      renderTimers();
    }

    if ($("active-timers-list")) {
      $("active-timers-list").addEventListener("click", (e) => {
        const toggleBtn = e.target.closest("[data-t-toggle]");
        const delBtn = e.target.closest("[data-t-del]");
        if (toggleBtn) {
          const toggleId = toggleBtn.getAttribute("data-t-toggle");
          timers = timers.map((t) => (t.id === toggleId ? { ...t, running: !t.running } : t));
          renderTimers();
        } else if (delBtn) {
          const delId = delBtn.getAttribute("data-t-del");
          timers = timers.filter((t) => t.id !== delId);
          renderTimers();
        }
      });
    }

    if ($("recent-timers-list")) {
      $("recent-timers-list").addEventListener("click", (e) => {
        const playBtn = e.target.closest("[data-recent-idx]");
        const delBtn = e.target.closest("[data-recent-del]");
        if (playBtn) {
          const idx = Number(playBtn.getAttribute("data-recent-idx"));
          if (Number.isNaN(idx) || !recentTimers[idx]) return;
          const item = recentTimers[idx];
          addRunningTimer(item.label, item.seconds);
        } else if (delBtn) {
          const idx = Number(delBtn.getAttribute("data-recent-del"));
          if (Number.isNaN(idx) || !recentTimers[idx]) return;
          recentTimers.splice(idx, 1);
          renderTimers();
        }
      });
    }

    if ($("custom-timer-form")) {
      $("custom-timer-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const label = ($("custom-timer-label")?.value || "").trim() || "Temporizador";
        const mins = Math.max(1, Math.min(180, Number($("custom-timer-mins")?.value) || 10));
        addRunningTimer(label, mins * 60);
        if ($("custom-timer-label")) $("custom-timer-label").value = "";
        $("custom-timer-form").classList.add("hidden");
      });
    }

    setInterval(() => {
      let changed = false;
      timers = timers.filter((t) => {
        if (!t.running) return false;
        changed = true;
        t.remainingSec -= 1;
        return t.remainingSec > 0;
      });
      if (changed) renderTimers();
    }, 1000);

    renderTimers();
  }

  function initWorldClockModule($, store, system) {
    let selectedCityIds = ["los-angeles", "new-york", "london", "tokyo"];

    function getCityTimeInfo(tz, now = new Date()) {
      const use24 = Boolean(store.getPrefs().use24Hour);
      try {
        const parts = new Intl.DateTimeFormat(use24 ? "en-GB" : "en-US", {
          timeZone: tz,
          hour: use24 ? "2-digit" : "numeric",
          minute: "2-digit",
          hour12: !use24
        }).formatToParts(now);
        const h = parts.find((p) => p.type === "hour")?.value || (use24 ? "00" : "12");
        const m = parts.find((p) => p.type === "minute")?.value || "00";
        const period = use24 ? "" : (parts.find((p) => p.type === "dayPeriod")?.value || "AM");

        const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const localDate = new Date(now.toLocaleString("en-US", { timeZone: localTz }));
        const cityDate = new Date(now.toLocaleString("en-US", { timeZone: tz }));
        const diffHours = Math.round((cityDate - localDate) / (1000 * 60 * 60));
        const dayTag =
          cityDate.getDate() === localDate.getDate()
            ? "HOY"
            : cityDate > localDate
              ? "MAÑANA"
              : "AYER";
        const sign = diffHours >= 0 ? `+${diffHours}` : `${diffHours}`;

        return {
          timeMain: `${h}:${m}`,
          period,
          offsetText: `${dayTag}, ${sign} HRS`
        };
      } catch (_) {
        return { timeMain: "12:00", period: use24 ? "" : "PM", offsetText: "HOY, +0 HRS" };
      }
    }

    function renderWorldList() {
      const list = $("world-clock-list");
      if (!list) return;
      const now = new Date();
      list.innerHTML = selectedCityIds
        .map((id) => {
          const city = WORLD_CITIES.find((c) => c.id === id);
          if (!city) return "";
          const info = getCityTimeInfo(city.tz, now);
          return `
            <li class="world-clock-row">
              <div class="world-city-meta">
                <span class="world-city-offset">${info.offsetText}</span>
                <strong class="world-city-name">${city.name}</strong>
              </div>
              <div class="world-city-time">${info.timeMain}${info.period ? ` <small>${info.period}</small>` : ""}</div>
            </li>`;
        })
        .join("");
    }

    function renderCitySearch(query = "") {
      const box = $("world-city-results");
      if (!box) return;
      const q = query.trim().toLowerCase();
      const matches = WORLD_CITIES.filter((c) => c.name.toLowerCase().includes(q));
      box.innerHTML = matches
        .map(
          (c) =>
            `<button type="button" class="glass-chip" data-add-city="${c.id}">${c.name}</button>`
        )
        .join("");
    }

    if ($("world-city-search")) {
      $("world-city-search").addEventListener("input", (e) => renderCitySearch(e.target.value));
    }

    if ($("world-city-results")) {
      $("world-city-results").addEventListener("click", (e) => {
        const cityId = e.target.getAttribute("data-add-city");
        if (!cityId) return;
        if (!selectedCityIds.includes(cityId)) {
          selectedCityIds.push(cityId);
          renderWorldList();
        }
        $("world-city-picker")?.classList.add("hidden");
      });
    }

    system.on("prefs:changed", renderWorldList);
    system.on("system:reset", renderWorldList);

    renderWorldList();
    renderCitySearch("");
    return { renderWorldList };
  }

  window.KronoSystem.registerApp({
    name: "alarms-timer",
    init(ctx) {
      const { $, store, system } = ctx;
      let activeTab = "alarms";

      initAlarmsModule(ctx);
      initStopwatchModule($);
      initTimersTabModule($);
      const worldApi = initWorldClockModule($, store, system);

      function switchClockTab(tabName) {
        activeTab = tabName;
        if (typeof system.markAnimating === "function") {
          system.markAnimating(260);
        }

        if ($("clock-app-section-title")) {
          $("clock-app-section-title").textContent = SECTION_TITLES[tabName] || "Reloj";
        }

        ["alarms", "stopwatch", "timers", "world"].forEach((key) => {
          const panel = $(`clock-tab-${key}`);
          if (panel) panel.classList.toggle("hidden", key !== tabName);
        });

        document.querySelectorAll("[data-clock-tab]").forEach((btn) => {
          btn.classList.toggle("is-active", btn.getAttribute("data-clock-tab") === tabName);
        });

        if ($("clock-app-add-btn")) {
          $("clock-app-add-btn").classList.toggle("hidden", tabName === "stopwatch");
        }
      }

      document.querySelectorAll("[data-clock-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          switchClockTab(btn.getAttribute("data-clock-tab"));
        });
      });

      if ($("clock-app-add-btn")) {
        $("clock-app-add-btn").addEventListener("click", () => {
          if (activeTab === "alarms") {
            $("alarm-form")?.classList.toggle("hidden");
          } else if (activeTab === "timers") {
            $("custom-timer-form")?.classList.toggle("hidden");
          } else if (activeTab === "world") {
            $("world-city-picker")?.classList.toggle("hidden");
          }
        });
      }

      system.on("clock:tick", () => {
        if (activeTab === "world" && worldApi) {
          worldApi.renderWorldList();
        }
      });

      switchClockTab("alarms");
    }
  });
})();