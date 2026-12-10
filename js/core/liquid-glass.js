/**
 * liquid-glass.js — Superficies Crystal Glass con filtro SVG y control de opacidad
 */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  const TARGET_SELECTORS = [
    ".glass-chip",
    ".iphone-alarm-pill",
    ".pager-dots",
    ".cc-panel",
    ".glass-card",
    ".dock-row",
    ".settings-category-card",
    ".settings-option-card",
    ".settings-profile-summary",
    ".settings-glass-control",
    ".settings-preview-menu-icon",
    ".settings-preview-search"
  ].join(",");

  function ensureSvgFilter() {
    if (document.getElementById("lg-svg-defs")) return;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.id = "lg-svg-defs";
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "fixed";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.overflow = "hidden";
    svg.style.pointerEvents = "none";

    const defs = document.createElementNS(SVG_NS, "defs");
    const filter = document.createElementNS(SVG_NS, "filter");
    filter.id = "lg-dist";
    filter.setAttribute("x", "-15%");
    filter.setAttribute("y", "-15%");
    filter.setAttribute("width", "130%");
    filter.setAttribute("height", "130%");

    const turb = document.createElementNS(SVG_NS, "feTurbulence");
    turb.setAttribute("type", "fractalNoise");
    turb.setAttribute("baseFrequency", "0.008 0.008");
    turb.setAttribute("numOctaves", "2");
    turb.setAttribute("seed", "7");
    turb.setAttribute("result", "noise");

    const blur = document.createElementNS(SVG_NS, "feGaussianBlur");
    blur.setAttribute("in", "noise");
    blur.setAttribute("stdDeviation", "2");
    blur.setAttribute("result", "smoothNoise");

    const disp = document.createElementNS(SVG_NS, "feDisplacementMap");
    disp.id = "lg-disp-map";
    disp.setAttribute("in", "SourceGraphic");
    disp.setAttribute("in2", "smoothNoise");
    disp.setAttribute("scale", "48");
    disp.setAttribute("xChannelSelector", "R");
    disp.setAttribute("yChannelSelector", "G");

    filter.appendChild(turb);
    filter.appendChild(blur);
    filter.appendChild(disp);
    defs.appendChild(filter);
    svg.appendChild(defs);

    document.body.insertBefore(svg, document.body.firstChild);
  }

  function applyGlassLevel(opacityPercent, blurValue) {
    const clamped = Math.max(0, Math.min(100, Number(opacityPercent ?? 35)));
    const ratio = clamped / 100;
    const isLight = document.body.classList.contains("theme-light");
    const alpha = 0.08 + ratio * 0.52;
    const alphaStrong = Math.min(0.72, alpha + 0.12);
    const borderAlpha = 0.1 + ratio * 0.18;
    const softBorderAlpha = borderAlpha * 0.35;
    const requestedBlur = Number(blurValue);
    const blurPx = Number.isFinite(requestedBlur)
      ? Math.max(8, Math.min(34, requestedBlur))
      : 8 + ratio * 26;
    const scaleVal = (68 - ratio * 44).toFixed(0);

    const root = document.documentElement.style;
    root.setProperty("--lg-alpha", alpha.toFixed(2));
    root.setProperty("--lg-alpha-strong", alphaStrong.toFixed(2));
    root.setProperty("--lg-blur", `${blurPx.toFixed(1)}px`);
    root.setProperty("--lg-border-alpha", borderAlpha.toFixed(2));
    root.setProperty("--lg-border-alpha-soft", softBorderAlpha.toFixed(2));
    root.setProperty("--lg-bg-light", `rgba(242, 242, 247, ${alpha.toFixed(2)})`);
    root.setProperty("--lg-bg-dark", `rgba(24, 30, 44, ${alpha.toFixed(2)})`);
    root.setProperty("--lg-bg-light-strong", `rgba(242, 242, 247, ${alphaStrong.toFixed(2)})`);
    root.setProperty("--lg-bg-dark-strong", `rgba(24, 30, 44, ${alphaStrong.toFixed(2)})`);
    root.setProperty(
      "--lg-tint-bg",
      isLight ? `rgba(242, 242, 247, ${alpha.toFixed(2)})` : `rgba(24, 30, 44, ${alpha.toFixed(2)})`
    );
    root.setProperty(
      "--lg-tint-strong",
      isLight
        ? `rgba(242, 242, 247, ${alphaStrong.toFixed(2)})`
        : `rgba(24, 30, 44, ${alphaStrong.toFixed(2)})`
    );
    root.setProperty("--lg-refract-opacity", (0.68 - ratio * 0.18).toFixed(2));

    const dispMap = document.getElementById("lg-disp-map");
    if (dispMap) {
      dispMap.setAttribute("scale", scaleVal);
    }
  }

  function attachLayersToElement(el) {
    if (el.dataset.lgMounted === "1") return;
    el.dataset.lgMounted = "1";
    el.classList.add("lg-stack-host");

    const filterLayer = document.createElement("span");
    filterLayer.className = "glass-filter";
    filterLayer.setAttribute("aria-hidden", "true");

    const overlayLayer = document.createElement("span");
    overlayLayer.className = "glass-overlay";
    overlayLayer.setAttribute("aria-hidden", "true");

    const specularLayer = document.createElement("span");
    specularLayer.className = "glass-specular";
    specularLayer.setAttribute("aria-hidden", "true");

    el.insertBefore(specularLayer, el.firstChild);
    el.insertBefore(overlayLayer, el.firstChild);
    el.insertBefore(filterLayer, el.firstChild);
  }

  function mountAllGlassLayers() {
    ensureSvgFilter();
    const prefs = window.KronoStore?.getPrefs?.() || {};
    applyGlassLevel(prefs.glassOpacity ?? 35, prefs.glassBlur ?? 18);
    document.querySelectorAll(TARGET_SELECTORS).forEach(attachLayersToElement);
  }

  function start() {
    mountAllGlassLayers();

    const observer = new MutationObserver(() => {
      mountAllGlassLayers();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }

  window.KronoLiquidGlass = {
    refreshTexture() {
      mountAllGlassLayers();
    },
    setOpacity(val) {
      const blur = window.KronoStore?.getPrefs?.()?.glassBlur ?? 18;
      applyGlassLevel(val, blur);
    },
    setBlur(val) {
      const opacity = window.KronoStore?.getPrefs?.()?.glassOpacity ?? 35;
      applyGlassLevel(opacity, val);
    }
  };
})();