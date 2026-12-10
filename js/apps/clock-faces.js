(function () {
  "use strict";

  const FACES_STORAGE_KEY = "kronoview_custom_faces_v2";
  const CUSTOM_WP_STORAGE_KEY = "kronoview_custom_wallpapers_v2";

  const CODE_WALLPAPERS = [
    {
      id: "wallpaper-0",
      name: "KronoView",
      cssBg: 'url("images/walpaper_0.png")'
    },
    {
      id: "ios-fluid-magenta",
      name: "Fluido Magenta",
      cssBg:
        "radial-gradient(ellipse 72% 58% at 24% 26%, rgba(255, 138, 216, 0.92) 0%, rgba(255, 45, 135, 0.55) 45%, transparent 75%)," +
        "radial-gradient(ellipse 68% 64% at 78% 72%, rgba(255, 64, 129, 0.85) 0%, rgba(131, 24, 114, 0.45) 50%, transparent 78%)," +
        "radial-gradient(circle at 52% 48%, rgba(255, 224, 245, 0.32) 0%, transparent 42%)," +
        "linear-gradient(160deg, #3a0d38 0%, #190624 55%, #09030f 100%)"
    },
    {
      id: "ios-orbit-cobalt",
      name: "Órbita Cobalto",
      cssBg:
        "radial-gradient(circle at 68% 24%, rgba(125, 211, 252, 0.85) 0%, rgba(37, 99, 235, 0.48) 46%, transparent 74%)," +
        "radial-gradient(circle at 26% 78%, rgba(56, 189, 248, 0.72) 0%, rgba(14, 116, 144, 0.35) 52%, transparent 78%)," +
        "repeating-radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.06) 0px, rgba(255, 255, 255, 0.06) 2px, transparent 2px, transparent 34px)," +
        "linear-gradient(145deg, #0b1938 0%, #071329 58%, #040814 100%)"
    },
    {
      id: "ios-prism-emerald",
      name: "Prisma Esmeralda",
      cssBg:
        "conic-gradient(from 210deg at 52% 46%, rgba(52, 211, 153, 0.72), rgba(16, 185, 129, 0.25), rgba(59, 130, 246, 0.38), rgba(167, 243, 208, 0.65), rgba(52, 211, 153, 0.72))," +
        "radial-gradient(circle at 30% 30%, rgba(167, 243, 208, 0.45) 0%, transparent 55%)," +
        "linear-gradient(180deg, #06281e 0%, #031512 100%)"
    },
    {
      id: "ios-solar-horizon",
      name: "Horizonte Solar",
      cssBg:
        "radial-gradient(circle at 50% 62%, rgba(253, 224, 71, 0.85) 0%, rgba(251, 146, 60, 0.65) 34%, rgba(244, 63, 94, 0.42) 62%, transparent 82%)," +
        "linear-gradient(180deg, #1d1135 0%, #4c1d4b 44%, #9a3412 78%, #431407 100%)"
    },
    {
      id: "ios-aurora-violet",
      name: "Aurora Violeta",
      cssBg:
        "radial-gradient(ellipse 80% 45% at 50% 22%, rgba(192, 132, 252, 0.75) 0%, rgba(129, 140, 248, 0.35) 52%, transparent 78%)," +
        "radial-gradient(ellipse 75% 50% at 50% 82%, rgba(236, 72, 153, 0.55) 0%, rgba(88, 28, 135, 0.3) 55%, transparent 80%)," +
        "linear-gradient(180deg, #090716 0%, #180c33 50%, #090612 100%)"
    },
    {
      id: "ios-carbon-mesh",
      name: "Malla Oscura",
      cssBg:
        "linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px)," +
        "linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px)," +
        "radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.14) 0%, transparent 62%)," +
        "linear-gradient(180deg, #12141a 0%, #050608 100%)"
    },
    {
      id: "ios-silk-daylight",
      name: "Seda Diurna",
      cssBg:
        "radial-gradient(circle at 22% 24%, rgba(125, 211, 252, 0.85) 0%, transparent 56%)," +
        "radial-gradient(circle at 78% 72%, rgba(249, 168, 212, 0.82) 0%, transparent 58%)," +
        "radial-gradient(circle at 55% 45%, rgba(254, 240, 138, 0.65) 0%, transparent 52%)," +
        "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)"
    }
  ];

  const ACCENT_COLORS = [
    { id: "cyan", name: "Cian", hex: "#38bdf8", ring: "rgba(56, 189, 248, 0.85)" },
    { id: "pink", name: "Rosa", hex: "#ff459e", ring: "rgba(255, 69, 158, 0.85)" },
    { id: "green", name: "Verde", hex: "#30d158", ring: "rgba(48, 209, 88, 0.85)" },
    { id: "orange", name: "Naranja", hex: "#ff9f0a", ring: "rgba(255, 159, 10, 0.85)" },
    { id: "purple", name: "Violeta", hex: "#bf5af2", ring: "rgba(191, 90, 242, 0.85)" },
    { id: "white", name: "Blanco", hex: "#ffffff", ring: "rgba(255, 255, 255, 0.9)" }
  ];

  const DEFAULT_FACES = [
    {
      id: "face-digital-cobalt",
      category: "DIGITAL",
      title: "Digital",
      style: "glass",
      wallpaperId: "wallpaper-0",
      customImage: "",
      imageTransform: { scale: 1, x: 0, y: 0, brightness: 100 },
      accentId: "cyan"
    },
    {
      id: "face-weather-solar",
      category: "WEATHER",
      title: "Clima",
      style: "weather",
      wallpaperId: "ios-solar-horizon",
      customImage: "",
      imageTransform: { scale: 1, x: 0, y: 0, brightness: 100 },
      accentId: "orange"
    },
    {
      id: "face-analog-emerald",
      category: "ANALOG",
      title: "Analógico",
      style: "analog",
      wallpaperId: "ios-prism-emerald",
      customImage: "",
      imageTransform: { scale: 1, x: 0, y: 0, brightness: 100 },
      accentId: "green"
    }
  ];

  window.KronoSystem.registerApp({
    name: "clock-faces",
    init({ $, store, system }) {
      let faces = [];
      let customWallpapers = [];
      let activeIndex = 0;
      let isWatchSelectorOpen = false;
      let isInlineEditing = false;
      let isInitialCarouselPositioning = false;
      let editTab = "tipo";

      let pendingUploadedImage = "";
      let cropState = { scale: 1.05, x: 0, y: 0, brightness: 100 };

      function normalizeTransform(tr) {
        return {
          scale: Number(tr?.scale ?? 1),
          x: Number(tr?.x ?? 0),
          y: Number(tr?.y ?? 0),
          brightness: Number(tr?.brightness ?? 100)
        };
      }

      function applySavedFaceOrder() {
        const order = window.KronoWatchOrder?.getOrder?.();
        if (!Array.isArray(order) || !order.length) return;
        const byId = new Map(faces.map((f) => [f.id, f]));
        const reordered = [];
        order.forEach((id) => {
          const item = byId.get(id);
          if (item) {
            reordered.push(item);
            byId.delete(id);
          }
        });
        byId.forEach((item) => reordered.push(item));
        faces = reordered;
      }

      function migrateLegacyDefaultFaces() {
        const legacyOrder = [
          "face-fluid-pink",
          "face-digital-cobalt",
          "face-analog-emerald",
          "face-weather-solar"
        ];
        if (faces.length !== legacyOrder.length
          || !legacyOrder.every((id, index) => faces[index]?.id === id)) return;

        const byId = new Map(faces.map((face) => [face.id, face]));
        const legacyFluid = byId.get("face-fluid-pink");
        const fluidTransform = normalizeTransform(legacyFluid.imageTransform);
        const fluidIsUnmodified = legacyFluid.category === "FLUIDO"
          && legacyFluid.title === "Fluido"
          && legacyFluid.style === "stacked"
          && legacyFluid.wallpaperId === "ios-fluid-magenta"
          && !legacyFluid.customImage
          && fluidTransform.scale === 1
          && fluidTransform.x === 0
          && fluidTransform.y === 0
          && fluidTransform.brightness === 100
          && legacyFluid.accentId === "pink";

        faces = DEFAULT_FACES.map((defaultFace) => {
          const savedFace = byId.get(defaultFace.id);
          if (defaultFace.id === "face-digital-cobalt"
            && savedFace.wallpaperId === "ios-orbit-cobalt") {
            return { ...savedFace, wallpaperId: "wallpaper-0" };
          }
          return savedFace;
        });
        if (!fluidIsUnmodified) faces.push(legacyFluid);

        window.KronoWatchOrder?.setOrder?.(faces.map((face) => face.id));
        saveFacesState();
      }

      function loadFacesState() {
        try {
          const savedFaces = JSON.parse(localStorage.getItem(FACES_STORAGE_KEY) || "null");
          if (Array.isArray(savedFaces) && savedFaces.length) {
            faces = savedFaces.map((f) => ({
              ...f,
              imageTransform: normalizeTransform(f.imageTransform),
              accentId: f.accentId || "cyan"
            }));
          } else {
            faces = DEFAULT_FACES.map((f) => ({
              ...f,
              imageTransform: { ...f.imageTransform }
            }));
          }
        } catch (_) {
          faces = DEFAULT_FACES.map((f) => ({
            ...f,
            imageTransform: { ...f.imageTransform }
          }));
        }

        migrateLegacyDefaultFaces();
        applySavedFaceOrder();

        try {
          const savedCustom = JSON.parse(localStorage.getItem(CUSTOM_WP_STORAGE_KEY) || "null");
          customWallpapers = Array.isArray(savedCustom) ? savedCustom : [];
        } catch (_) {
          customWallpapers = [];
        }

        const idx = getPersistedActiveFaceIndex();
        activeIndex = idx >= 0 ? idx : 0;
      }

      function getPersistedActiveFaceIndex() {
        const prefs = store.getPrefs();
        const byId = prefs.activeFaceId
          ? faces.findIndex((face) => face.id === prefs.activeFaceId)
          : -1;
        return byId >= 0 ? byId : faces.findIndex((face) => face.style === prefs.faceStyle);
      }

      function saveFacesState() {
        try {
          localStorage.setItem(FACES_STORAGE_KEY, JSON.stringify(faces));
        } catch (_) {}
      }

      function saveCustomWallpapers() {
        try {
          localStorage.setItem(CUSTOM_WP_STORAGE_KEY, JSON.stringify(customWallpapers));
        } catch (_) {}
      }

      function getAccent(accentId) {
        return ACCENT_COLORS.find((a) => a.id === accentId) || ACCENT_COLORS[0];
      }

      function resolveCodeBackground(wallpaperId) {
        const item = CODE_WALLPAPERS.find((w) => w.id === wallpaperId) || CODE_WALLPAPERS[0];
        return item.cssBg;
      }

      function getDefaultTimeAwareSky() {
        if (window.__kronoCurrentPrimarySky) return window.__kronoCurrentPrimarySky;
        const h = new Date().getHours();
        return h >= 6 && h < 18 ? "clearDay" : "clearNight";
      }

      function syncWeatherBackdropCanvas(isWeatherFace) {
        const wxCanvas = $("wx-sky-canvas");
        const weatherModal = $("modal-weather");
        const viewFace = $("view-face");
        document.body.classList.toggle("is-weather-face", Boolean(isWeatherFace));
        if (viewFace) {
          viewFace.classList.toggle("is-weather-face", Boolean(isWeatherFace));
        }
        if (weatherModal) {
          weatherModal.querySelector("#wx-sky-canvas-bg")?.remove();
        }
        if (wxCanvas && weatherModal && wxCanvas.parentElement !== weatherModal) {
          weatherModal.insertBefore(wxCanvas, weatherModal.firstChild);
        }
        if (window.KronoSkyCanvas && typeof window.KronoSkyCanvas.setSky === "function") {
          window.KronoSkyCanvas.setSky(
            window.__kronoCurrentPrimarySky || getDefaultTimeAwareSky()
          );
        }
      }

      function applyBackgroundLayer(face) {
        const bgLayer = $("bg-layer");
        if (!bgLayer || !face) return;

        const isWeather = face.style === "weather";
        syncWeatherBackdropCanvas(isWeather);

        if (isWeather) {
          bgLayer.style.backgroundImage = "none";
          bgLayer.style.background = "transparent";
          bgLayer.style.transform = "translate3d(0, 0, 0)";
          bgLayer.style.filter = "none";
          return;
        }

        const tr = normalizeTransform(face.imageTransform);
        if (face.customImage) {
          bgLayer.style.background = "none";
          bgLayer.style.backgroundColor = "#05070d";
          bgLayer.style.backgroundImage = `url("${face.customImage}")`;
          bgLayer.style.backgroundSize = "cover";
          bgLayer.style.backgroundPosition = `${50 + tr.x * 0.45}% ${50 + tr.y * 0.45}%`;
          bgLayer.style.transform = `translate3d(0, 0, 0) scale(${tr.scale})`;
          bgLayer.style.filter = `brightness(${tr.brightness / 100})`;
        } else {
          bgLayer.style.backgroundImage = "none";
          bgLayer.style.background = resolveCodeBackground(face.wallpaperId);
          bgLayer.style.backgroundSize = "cover";
          bgLayer.style.backgroundPosition = "center center";
          bgLayer.style.transform = "translate3d(0, 0, 0)";
          bgLayer.style.filter = "none";
        }
      }

      function applyActiveFaceToStage() {
        const face = faces[activeIndex] || faces[0];
        if (!face) return;

        store.setPref("faceStyle", face.style);
        store.setPref("activeFaceId", face.id);
        store.setPref("wallpaper", face.wallpaperId);

        const map = {
          stacked: "face-style-stacked",
          glass: "face-style-glass",
          analog: "face-style-analog",
          weather: "face-style-weather"
        };

// When activating weather face, sync the sky canvas
if (face.style === "weather" && window.KronoSkyCanvas && typeof window.KronoSkyCanvas.setSky === "function") {
  window.KronoSkyCanvas.setSky(window.__kronoCurrentPrimarySky || getDefaultTimeAwareSky());
}
        const targetId = map[face.style] || "face-style-glass";

        ["face-style-stacked", "face-style-glass", "face-style-analog", "face-style-weather"].forEach((id) => {
          const el = $(id);
          if (el) el.classList.toggle("hidden", id !== targetId);
        });

        const acc = getAccent(face.accentId);
        document.documentElement.style.setProperty("--watch-accent-color", acc.hex);
        document.documentElement.style.setProperty("--watch-accent-ring", acc.ring);

        applyBackgroundLayer(face);
      }

      function buildTicks(containerId, radiusPx) {
        const box = $(containerId);
        if (!box || box.childElementCount > 0) return;
        for (let i = 0; i < 60; i++) {
          const tick = document.createElement("span");
          const isMajor = i % 5 === 0;
          tick.className = `analog-tick ${isMajor ? "is-major" : ""}`;
          tick.style.transform = `rotate(${i * 6}deg)`;
          tick.style.transformOrigin = `50% ${radiusPx}px`;
          box.appendChild(tick);
        }
      }

      function updateEditDrawerUI() {
        const drawer = $("watch-edit-drawer");
        const face = faces[activeIndex] || faces[0];
        if (!drawer || !face) return;

        drawer.classList.toggle("hidden", !isInlineEditing);
        if (!isInlineEditing) return;

        document.querySelectorAll("[data-watch-edit-tab]").forEach((btn) => {
          btn.classList.toggle("is-active", btn.getAttribute("data-watch-edit-tab") === editTab);
        });

        $("watch-panel-tipo")?.classList.toggle("hidden", editTab !== "tipo");
        $("watch-panel-fondo")?.classList.toggle("hidden", editTab !== "fondo");
        $("watch-panel-color")?.classList.toggle("hidden", editTab !== "color");

        document.querySelectorAll("[data-watch-type]").forEach((btn) => {
          btn.classList.toggle("is-active", btn.getAttribute("data-watch-type") === face.style);
        });

        const grid = $("watch-code-wp-grid");
        if (grid) {
          const allItems = [
            ...CODE_WALLPAPERS.map((w) => ({ id: w.id, name: w.name, cssBg: w.cssBg, isCustom: false })),
            ...customWallpapers.map((cw) => ({ id: cw.id, name: cw.name, dataUrl: cw.dataUrl, isCustom: true }))
          ];
          grid.innerHTML = allItems
            .map((item) => {
              const selected = item.isCustom
                ? face.customImage === item.dataUrl
                : !face.customImage && face.wallpaperId === item.id;
              const bgStyle = item.isCustom
                ? `background-image:url("${item.dataUrl}");`
                : `background:${item.cssBg};`;
              return `<button type="button" class="watch-wp-swatch ${selected ? "is-selected" : ""}" data-watch-wp-id="${item.id}" data-wp-custom="${item.isCustom ? "1" : "0"}" style="${bgStyle}" title="${item.name}"></button>`;
            })
            .join("");
        }

        const colorRow = $("watch-color-swatches");
        if (colorRow) {
          colorRow.innerHTML = ACCENT_COLORS.map((c) => {
            const active = (face.accentId || "cyan") === c.id;
            return `<button type="button" class="watch-color-dot ${active ? "is-selected" : ""}" data-watch-color-id="${c.id}" style="background:${c.hex};" title="${c.name}" aria-label="${c.name}"></button>`;
          }).join("");
        }
      }

      function syncFacesFromCarouselDOM() {
        const carousel = $("watch-carousel");
        if (!carousel) return;
        const domIds = Array.from(carousel.querySelectorAll(".watch-card[data-face-id]"))
          .map((c) => c.dataset.faceId);
        if (!domIds.length) return;
        const byId = new Map(faces.map((f) => [f.id, f]));
        const nextFaces = [];
        domIds.forEach((id) => {
          const f = byId.get(id);
          if (f) {
            nextFaces.push(f);
            byId.delete(id);
          }
        });
        byId.forEach((f) => nextFaces.push(f));
        faces = nextFaces;
        window.KronoWatchOrder?.setOrder?.(faces.map((face) => face.id));
        saveFacesState();
        updateCenteredWatchUI();
      }

      function renderWatchCarousel(preserveActiveIndex = false) {
        const carousel = $("watch-carousel");
        const titleEl = $("watch-face-title");
        if (!carousel) return;

        const now = new Date();
        const use24 = Boolean(store.getPrefs().use24Hour);
        const fmt = system.formatClockDisplay(now, use24);
        const miniTime = use24 ? fmt.fullStr : `${fmt.hourPart}:${fmt.minutePart}`;

        carousel.innerHTML = "";

        faces.forEach((face, idx) => {
          const acc = getAccent(face.accentId);
          const card = document.createElement("div");
          card.className = `watch-card ${idx === activeIndex ? "is-centered" : ""} ${idx === activeIndex && isInlineEditing ? "is-editing-ring" : ""}`;
          card.dataset.faceId = face.id;
          card.style.setProperty("--card-accent", acc.ring);

          const screen = document.createElement("div");
          screen.className = "watch-card-screen";
          if (face.style === "weather") {
            const isNightNow = getDefaultTimeAwareSky() === "clearNight";
            screen.style.background = isNightNow
              ? "linear-gradient(180deg, #070d1f 0%, #101f42 55%, #1d3566 100%)"
              : "linear-gradient(180deg, #1a6fd1 0%, #3898ec 55%, #66b8f7 100%)";
          } else if (face.customImage) {
            const tr = normalizeTransform(face.imageTransform);
            screen.style.backgroundImage = `url("${face.customImage}")`;
            screen.style.backgroundPosition = `${50 + tr.x * 0.45}% ${50 + tr.y * 0.45}%`;
            screen.style.filter = `brightness(${tr.brightness / 100})`;
          } else {
            screen.style.background = resolveCodeBackground(face.wallpaperId);
          }

          const catBadge = document.createElement("div");
          catBadge.className = "watch-card-category";
          catBadge.textContent = face.category || "DIGITAL";
          screen.appendChild(catBadge);

          const preview = document.createElement("div");
          if (face.style === "stacked") {
            preview.className = "watch-preview-stacked";
            preview.innerHTML = `<span class="wps-h">${fmt.hourPart}</span><span class="wps-m">${fmt.minutePart}</span>`;
          } else if (face.style === "analog") {
            preview.className = "watch-preview-analog";
            const hDeg = ((now.getHours() % 12) + now.getMinutes() / 60) * 30;
            const mDeg = now.getMinutes() * 6;
            preview.innerHTML = `
              <div class="wpa-ring"></div>
              <div class="wpa-hand wpa-h" style="transform:rotate(${hDeg}deg)"></div>
              <div class="wpa-hand wpa-m" style="transform:rotate(${mDeg}deg)"></div>
              <span class="wpa-dot" style="background:${acc.hex};"></span>
            `;
          } else if (face.style === "weather") {
            const tempTxt = ($("face-weather-temp")?.textContent || "--°").trim();
            preview.className = "watch-preview-weather";
            preview.innerHTML = `<span class="wpw-temp">${tempTxt}</span><span class="wpw-sub">CLIMA</span>`;
          } else {
            preview.className = "watch-preview-glass";
            preview.textContent = miniTime;
          }

          screen.appendChild(preview);
          card.appendChild(screen);

          if (isInlineEditing && idx === activeIndex) {
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "watch-delete-face-btn";
            deleteButton.disabled = faces.length <= 1;
            deleteButton.title = faces.length <= 1
              ? "Debe quedar al menos una carátula"
              : `Eliminar ${face.title}`;
            deleteButton.setAttribute("aria-label", deleteButton.title);
            deleteButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5" /></svg>';
            deleteButton.addEventListener("click", (event) => {
              event.stopPropagation();
              deleteWatchFace(face.id);
            });
            card.appendChild(deleteButton);
          }

          card.addEventListener("click", (e) => {
            if (e.target.closest(".watch-reorder-controls")) return;
            if (isInlineEditing) return;
            const currentIdx = Array.from(carousel.querySelectorAll(".watch-card[data-face-id]")).indexOf(card);
            if (currentIdx !== activeIndex && currentIdx >= 0) {
              activeIndex = currentIdx;
              scrollCarouselTo(activeIndex);
              updateCenteredWatchUI();
            } else {
              commitFaceSelection(activeIndex, true);
            }
          });

          carousel.appendChild(card);
        });

        if (!preserveActiveIndex) updateCenteredWatchUI();
        updateEditDrawerUI();
        if (titleEl && faces[activeIndex]) {
          titleEl.textContent = faces[activeIndex].title;
        }
      }

      function scrollCarouselTo(idx, behavior = "smooth") {
        const carousel = $("watch-carousel");
        if (!carousel) return;
        const cards = carousel.querySelectorAll(".watch-card");
        const target = cards[idx];
        if (!target) return;
        const left = target.offsetLeft - (carousel.clientWidth - target.clientWidth) / 2;
        const targetLeft = Math.max(0, left);
        if (behavior === "instant") {
          carousel.scrollLeft = targetLeft;
        } else {
          carousel.scrollTo({ left: targetLeft, behavior });
        }
      }

      function updateCenteredWatchUI() {
        const carousel = $("watch-carousel");
        const titleEl = $("watch-face-title");
        if (!carousel || isInlineEditing || isInitialCarouselPositioning) return;
        const cards = carousel.querySelectorAll(".watch-card");
        const center = carousel.scrollLeft + carousel.clientWidth / 2;

        let bestIdx = activeIndex;
        let bestDist = Infinity;

        cards.forEach((card, i) => {
          const cardCenter = card.offsetLeft + card.clientWidth / 2;
          const dist = Math.abs(center - cardCenter);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
          }
        });

        activeIndex = bestIdx;
        cards.forEach((card, i) => {
          card.classList.toggle("is-centered", i === activeIndex);
        });

        if (titleEl && faces[activeIndex]) {
          titleEl.textContent = faces[activeIndex].title;
        }
      }

      function commitFaceSelection(idx, exitSwitcher = true) {
        activeIndex = Math.max(0, Math.min(faces.length - 1, idx));
        saveFacesState();
        applyActiveFaceToStage();
        if (exitSwitcher) {
          closeWatchSelector();
        }
      }

      function deleteWatchFace(faceId) {
        if (faces.length <= 1) return;
        const faceIndex = faces.findIndex((face) => face.id === faceId);
        if (faceIndex < 0) return;

        const face = faces[faceIndex];
        if (!window.confirm(`¿Eliminar la carátula "${face.title}"?`)) return;

        faces.splice(faceIndex, 1);
        activeIndex = Math.min(faceIndex, faces.length - 1);
        saveFacesState();
        window.KronoWatchOrder?.setOrder?.(faces.map((item) => item.id));
        applyActiveFaceToStage();
        renderWatchCarousel(true);
        requestAnimationFrame(() => scrollCarouselTo(activeIndex, "instant"));
      }

      function openWatchSelector() {
        const persistedIndex = getPersistedActiveFaceIndex();
        if (persistedIndex >= 0) activeIndex = persistedIndex;
        isWatchSelectorOpen = true;
        isInlineEditing = false;
        isInitialCarouselPositioning = true;
        document.body.classList.add("is-watch-selecting");
        $("view-face")?.classList.add("is-watch-selecting");
        $("watch-face-title")?.classList.remove("hidden");
        $("watch-switcher-actions")?.classList.remove("hidden");
        $("watch-add-floating-btn")?.classList.remove("hidden");
        renderWatchCarousel(true);
        requestAnimationFrame(() => {
          scrollCarouselTo(activeIndex, "instant");
          isInitialCarouselPositioning = false;
          updateCenteredWatchUI();
        });
      }

      function closeWatchSelector() {
        isWatchSelectorOpen = false;
        isInlineEditing = false;
        isInitialCarouselPositioning = false;
        document.body.classList.remove("is-watch-selecting");
        $("view-face")?.classList.remove("is-watch-selecting");
        $("watch-face-title")?.classList.add("hidden");
        $("watch-switcher-actions")?.classList.add("hidden");
        $("watch-add-floating-btn")?.classList.add("hidden");
        $("watch-edit-drawer")?.classList.add("hidden");
      }

      function syncCropPreview() {
        const previewBox = $("img-crop-preview-box");
        if (!previewBox || !pendingUploadedImage) return;
        previewBox.style.backgroundImage = `url("${pendingUploadedImage}")`;
        previewBox.style.backgroundPosition = `${50 + cropState.x * 0.45}% ${50 + cropState.y * 0.45}%`;
        previewBox.style.transform = `scale(${cropState.scale})`;
        previewBox.style.filter = `brightness(${cropState.brightness / 100})`;

        if ($("crop-scale-val")) $("crop-scale-val").textContent = `${Math.round(cropState.scale * 100)}%`;
        if ($("crop-bright-val")) $("crop-bright-val").textContent = `${cropState.brightness}%`;
      }

      function openImageCropModal(dataUrl) {
        pendingUploadedImage = dataUrl;
        const current = faces[activeIndex] || {};
        const tr = normalizeTransform(current.imageTransform);
        cropState = {
          scale: Math.max(1, tr.scale),
          x: tr.x,
          y: tr.y,
          brightness: tr.brightness
        };

        if ($("crop-scale-range")) $("crop-scale-range").value = String(Math.round(cropState.scale * 100));
        if ($("crop-x-range")) $("crop-x-range").value = String(cropState.x);
        if ($("crop-y-range")) $("crop-y-range").value = String(cropState.y);
        if ($("crop-bright-range")) $("crop-bright-range").value = String(cropState.brightness);

        syncCropPreview();
        system.openModal("modal-image-crop");
      }

      if ($("btn-open-watch-selector")) {
        $("btn-open-watch-selector").addEventListener("click", openWatchSelector);
      }

      if ($("watch-edit-btn")) {
        $("watch-edit-btn").addEventListener("click", () => {
          isInlineEditing = !isInlineEditing;
          editTab = "tipo";
          renderWatchCarousel();
        });
      }

      if ($("watch-done-btn")) {
        $("watch-done-btn").addEventListener("click", () => {
          commitFaceSelection(activeIndex, true);
        });
      }

      if ($("watch-add-floating-btn")) {
        $("watch-add-floating-btn").addEventListener("click", () => {
          const base = faces[activeIndex] || faces[0];
          const newFace = {
            id: `face-${Date.now()}`,
            category: "DIGITAL",
            title: "Nueva Carátula",
            style: base.style || "glass",
            wallpaperId: base.wallpaperId || "ios-orbit-cobalt",
            customImage: "",
            imageTransform: { scale: 1, x: 0, y: 0, brightness: 100 },
            accentId: base.accentId || "cyan"
          };
          faces.push(newFace);
          activeIndex = faces.length - 1;
          isInlineEditing = true;
          editTab = "tipo";
          renderWatchCarousel();
          requestAnimationFrame(() => scrollCarouselTo(activeIndex));
        });
      }

      document.querySelectorAll("[data-watch-edit-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          editTab = btn.getAttribute("data-watch-edit-tab") || "tipo";
          updateEditDrawerUI();
        });
      });

      document.querySelectorAll("[data-watch-type]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextStyle = btn.getAttribute("data-watch-type");
          const face = faces[activeIndex];
          if (!face || !nextStyle) return;
          face.style = nextStyle;
          face.category = {
            stacked: "FLUIDO",
            glass: "DIGITAL",
            analog: "ANALOG",
            weather: "WEATHER"
          }[nextStyle] || "DIGITAL";
          face.title = {
            stacked: "Fluido",
            glass: "Digital",
            analog: "Analógico",
            weather: "Clima"
          }[nextStyle] || "Digital";
          saveFacesState();
          applyActiveFaceToStage();
          renderWatchCarousel();
        });
      });

      if ($("watch-code-wp-grid")) {
        $("watch-code-wp-grid").addEventListener("click", (e) => {
          const swatch = e.target.closest("[data-watch-wp-id]");
          const face = faces[activeIndex];
          if (!swatch || !face) return;

          const id = swatch.getAttribute("data-watch-wp-id");
          const isCustom = swatch.getAttribute("data-wp-custom") === "1";

          if (isCustom) {
            const cw = customWallpapers.find((w) => w.id === id);
            if (cw && cw.dataUrl) {
              face.customImage = cw.dataUrl;
              face.imageTransform = normalizeTransform(cw.transform);
              openImageCropModal(cw.dataUrl);
              return;
            }
          } else {
            face.customImage = "";
            face.wallpaperId = id;
          }

          saveFacesState();
          applyActiveFaceToStage();
          renderWatchCarousel();
        });
      }

      if ($("watch-upload-photo-btn") && $("watch-photo-input")) {
        $("watch-upload-photo-btn").addEventListener("click", () => {
          $("watch-photo-input").click();
        });

        $("watch-photo-input").addEventListener("change", (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || "");
            if (!dataUrl) return;
            openImageCropModal(dataUrl);
          };
          reader.readAsDataURL(file);
          e.target.value = "";
        });
      }

      if ($("crop-scale-range")) {
        $("crop-scale-range").addEventListener("input", (e) => {
          cropState.scale = Number(e.target.value) / 100;
          syncCropPreview();
        });
      }
      if ($("crop-x-range")) {
        $("crop-x-range").addEventListener("input", (e) => {
          cropState.x = Number(e.target.value);
          syncCropPreview();
        });
      }
      if ($("crop-y-range")) {
        $("crop-y-range").addEventListener("input", (e) => {
          cropState.y = Number(e.target.value);
          syncCropPreview();
        });
      }
      if ($("crop-bright-range")) {
        $("crop-bright-range").addEventListener("input", (e) => {
          cropState.brightness = Number(e.target.value);
          syncCropPreview();
        });
      }

      if ($("btn-accept-image-crop")) {
        $("btn-accept-image-crop").addEventListener("click", () => {
          const face = faces[activeIndex];
          if (face && pendingUploadedImage) {
            const wpId = `photo-${Date.now()}`;
            customWallpapers.unshift({
              id: wpId,
              name: "Foto ajustada",
              dataUrl: pendingUploadedImage,
              transform: { ...cropState }
            });
            if (customWallpapers.length > 6) {
              customWallpapers = customWallpapers.slice(0, 6);
            }
            saveCustomWallpapers();

            face.customImage = pendingUploadedImage;
            face.wallpaperId = wpId;
            face.imageTransform = { ...cropState };
            saveFacesState();
            applyActiveFaceToStage();
            renderWatchCarousel();
          }
          pendingUploadedImage = "";
          system.closeModal("modal-image-crop");
        });
      }

      if ($("btn-cancel-image-crop")) {
        $("btn-cancel-image-crop").addEventListener("click", () => {
          pendingUploadedImage = "";
          system.closeModal("modal-image-crop");
        });
      }

      if ($("watch-color-swatches")) {
        $("watch-color-swatches").addEventListener("click", (e) => {
          const dot = e.target.closest("[data-watch-color-id]");
          const face = faces[activeIndex];
          if (!dot || !face) return;
          face.accentId = dot.getAttribute("data-watch-color-id") || "cyan";
          saveFacesState();
          applyActiveFaceToStage();
          renderWatchCarousel();
        });
      }

      const faceStage = $("view-face");
      if (faceStage) {
        let pressTimer = null;
        let startX = null;
        let startY = null;
        let longPressTriggered = false;

        const clearPressTimer = () => {
          if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
          }
        };

        faceStage.addEventListener("pointerdown", (e) => {
          if (isWatchSelectorOpen) return;
          if (e.target.closest("button") || e.target.closest("[data-open-modal]")) {
            return;
          }

          startX = e.clientX;
          startY = e.clientY;
          longPressTriggered = false;

          clearPressTimer();
          pressTimer = setTimeout(() => {
            longPressTriggered = true;
            openWatchSelector();
          }, 450);
        });

        faceStage.addEventListener("pointermove", (e) => {
          if (startX === null || longPressTriggered) return;
          const dx = Math.abs(e.clientX - startX);
          const dy = Math.abs(e.clientY - startY);
          if (dx > 12 || dy > 12) {
            clearPressTimer();
          }
        }, { passive: true });

        faceStage.addEventListener("pointerup", () => {
          clearPressTimer();
          startX = null;
          startY = null;
        }, { passive: true });

        faceStage.addEventListener("pointercancel", () => {
          clearPressTimer();
          startX = null;
          startY = null;
        }, { passive: true });
      }

      const carouselEl = $("watch-carousel");
      if (carouselEl) {
        carouselEl.addEventListener("scroll", () => {
          if (isWatchSelectorOpen && !isInlineEditing) updateCenteredWatchUI();
        }, { passive: true });

        carouselEl.addEventListener("click", (e) => {
          if (e.target.closest(".watch-reorder-controls")) {
            requestAnimationFrame(syncFacesFromCarouselDOM);
          }
        });

        carouselEl.addEventListener("drop", () => {
          requestAnimationFrame(syncFacesFromCarouselDOM);
        });
      }

      system.on("clock:tick", () => {
        if (isWatchSelectorOpen && !isInlineEditing) updateCenteredWatchUI();
      });

      system.on("system:reset", () => {
        localStorage.removeItem(FACES_STORAGE_KEY);
        localStorage.removeItem(CUSTOM_WP_STORAGE_KEY);
        loadFacesState();
        applyActiveFaceToStage();
      });

      buildTicks("big-analog-ticks", 165);
      loadFacesState();
      applyActiveFaceToStage();
    }
  });
})();