(function () {
  "use strict";

  const STORAGE_KEY = "kronoview_home_layout_v1";
  const LONG_PRESS_MS = 550;

  let editMode = false;
  let draggedItem = null;
  let pressTimer = null;
  let pressStartX = 0;
  let pressStartY = 0;

  function loadOrder() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveOrder(grid) {
    if (!grid) return;
    const ids = Array.from(grid.children)
      .map((el) => el.dataset.homeItemId)
      .filter(Boolean);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch (_) {}
  }

  function ensureItemIds(grid) {
    Array.from(grid.children).forEach((el, idx) => {
      if (!el.dataset.homeItemId) {
        const baseId =
          el.dataset.app ||
          el.id ||
          (el.classList.contains("hv-widget-sun")
            ? "widget-sun"
            : el.classList.contains("hv-widget-note")
            ? "widget-note"
            : el.classList.contains("hv-widget-reminders")
            ? "widget-reminders"
            : `home-item-${idx}`);
        el.dataset.homeItemId = baseId;
      }
    });
  }

  function applySavedOrder(grid) {
    const saved = loadOrder();
    if (!saved || !saved.length) return;
    const map = new Map();
    Array.from(grid.children).forEach((el) => {
      if (el.dataset.homeItemId) {
        map.set(el.dataset.homeItemId, el);
      }
    });
    saved.forEach((id) => {
      const el = map.get(id);
      if (el) {
        grid.appendChild(el);
        map.delete(id);
      }
    });
    map.forEach((el) => grid.appendChild(el));
  }

  function swapItems(grid, sourceEl, targetEl) {
    if (!grid || !sourceEl || !targetEl || sourceEl === targetEl) return;
    const children = Array.from(grid.children);
    const fromIdx = children.indexOf(sourceEl);
    const toIdx = children.indexOf(targetEl);
    if (fromIdx === -1 || toIdx === -1) return;

    if (fromIdx < toIdx) {
      grid.insertBefore(sourceEl, targetEl.nextSibling);
    } else {
      grid.insertBefore(sourceEl, targetEl);
    }
    saveOrder(grid);
  }

  function ensureDoneBar(sheet) {
    if (!sheet) return;
    let bar = sheet.querySelector(".hv-arrange-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "hv-arrange-bar";
      bar.innerHTML = `
        <button type="button" class="glass-chip" data-hv-reset>Restaurar</button>
        <button type="button" class="glass-chip is-accent" data-hv-done>Listo ✓</button>
      `;
      sheet.appendChild(bar);

      bar.querySelector("[data-hv-done]")?.addEventListener("click", (e) => {
        e.stopPropagation();
        setEditMode(false);
      });
      bar.querySelector("[data-hv-reset]")?.addEventListener("click", (e) => {
        e.stopPropagation();
        resetLayout();
      });
    }
  }

  function clearPressTimer() {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  }

  function bindItemEvents(grid) {
    Array.from(grid.children).forEach((item) => {
      if (item.dataset.hvDragBound === "1") return;
      item.dataset.hvDragBound = "1";
      item.setAttribute("draggable", "true");

      item.addEventListener("pointerdown", (e) => {
        if (editMode) return;
        pressStartX = e.clientX;
        pressStartY = e.clientY;
        clearPressTimer();
        pressTimer = setTimeout(() => {
          setEditMode(true);
        }, LONG_PRESS_MS);
      });

      item.addEventListener("pointermove", (e) => {
        if (!pressTimer) return;
        if (Math.hypot(e.clientX - pressStartX, e.clientY - pressStartY) > 10) {
          clearPressTimer();
        }
      });

      item.addEventListener("pointerup", clearPressTimer);
      item.addEventListener("pointercancel", clearPressTimer);

      item.addEventListener(
        "click",
        (e) => {
          if (editMode) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        },
        true
      );

      item.addEventListener("dragstart", (e) => {
        if (!editMode) {
          e.preventDefault();
          return;
        }
        draggedItem = item;
        item.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", item.dataset.homeItemId || "");
        }
      });

      item.addEventListener("dragover", (e) => {
        if (!editMode || !draggedItem || draggedItem === item) return;
        e.preventDefault();
        item.classList.add("is-drag-over");
      });

      item.addEventListener("dragleave", () => {
        item.classList.remove("is-drag-over");
      });

      item.addEventListener("drop", (e) => {
        if (!editMode || !draggedItem || draggedItem === item) return;
        e.preventDefault();
        item.classList.remove("is-drag-over");
        swapItems(grid, draggedItem, item);
      });

      item.addEventListener("dragend", () => {
        item.classList.remove("is-dragging");
        Array.from(grid.children).forEach((el) => el.classList.remove("is-drag-over"));
        draggedItem = null;
      });
    });
  }

  function setEditMode(active) {
    editMode = Boolean(active);
    const sheet = document.querySelector(".home-sheet");
    if (sheet) {
      sheet.classList.toggle("is-arranging", editMode);
    }
    document.body.classList.toggle("is-home-arranging", editMode);
  }

  function resetLayout() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    window.location.reload();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const grid = document.querySelector(".hv-app-grid");
    const sheet = document.querySelector(".home-sheet");
    if (!grid) return;

    ensureItemIds(grid);
    applySavedOrder(grid);
    bindItemEvents(grid);

    const observer = new MutationObserver(() => {
      ensureItemIds(grid);
      bindItemEvents(grid);
    });
    observer.observe(grid, { childList: true });
  });

  window.KronoHomeGrid = {
    setEditMode,
    toggleEditMode() {
      setEditMode(!editMode);
      return editMode;
    },
    isEditMode() {
      return editMode;
    },
    resetLayout
  };
})();