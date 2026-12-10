(function () {
  "use strict";

  const TODOIST_API_BASE = "https://api.todoist.com/api/v1";

  const PROJECT_PALETTE = [
    { key: "blue", hex: "#007aff", icon: "📋" },
    { key: "green", hex: "#30d158", icon: "🛒" },
    { key: "orange", hex: "#ff9f0a", icon: "⚡" },
    { key: "purple", hex: "#bf5af2", icon: "🧘" },
    { key: "red", hex: "#ff453a", icon: "📌" },
    { key: "teal", hex: "#64d2ff", icon: "🎁" }
  ];

  function unwrapList(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.results)) return payload.results;
    if (payload && Array.isArray(payload.items)) return payload.items;
    return [];
  }

  function todayIsoDate() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatDueBadge(due, use24Hour = false) {
    if (!due) return "";
    if (due.datetime) {
      const dt = new Date(due.datetime);
      if (!Number.isNaN(dt.getTime())) {
        const today = todayIsoDate();
        const itemDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        const h24 = dt.getHours();
        const mm = String(dt.getMinutes()).padStart(2, "0");
        const timeStr = use24Hour
          ? `${String(h24).padStart(2, "0")}:${mm}`
          : `${h24 % 12 === 0 ? 12 : h24 % 12}:${mm} ${h24 >= 12 ? "PM" : "AM"}`;
        return itemDate === today ? `Hoy, ${timeStr}` : `${dt.getDate()}/${dt.getMonth() + 1} · ${timeStr}`;
      }
    }
    if (due.date) {
      if (due.date === todayIsoDate()) return "Hoy";
      return due.string || due.date;
    }
    return due.string || "";
  }

  window.KronoSystem.registerApp({
    name: "reminders",
    init({ $, store, system }) {
      let projects = [];
      let tasks = [];
      let activeView = { type: "smart", id: "all", title: "Mis Tareas", accent: "#007aff" };
      let syncState = "idle"; // idle | syncing | synced | offline | error
      let isFormOpen = false;
      let isNewListOpen = false;

      function getToken() {
        return (store.getPrefs().todoistToken || "").trim();
      }

      function is24Hour() {
        return Boolean(store.getPrefs().use24Hour);
      }

      function loadCache() {
        try {
          const raw = JSON.parse(localStorage.getItem(store.TODOIST_CACHE_KEY) || "null");
          if (raw && typeof raw === "object") {
            projects = Array.isArray(raw.projects) ? raw.projects : [];
            tasks = Array.isArray(raw.tasks) ? raw.tasks : [];
            return;
          }
        } catch (_) {}

        try {
          const legacy = JSON.parse(localStorage.getItem(store.REMINDERS_KEY) || "null");
          if (Array.isArray(legacy) && legacy.length) {
            tasks = legacy.map((item) => ({
              id: String(item.id || Date.now()),
              content: item.text || "Recordatorio",
              description: "",
              project_id: "local-inbox",
              priority: 1,
              checked: Boolean(item.done),
              due: item.time ? { date: todayIsoDate(), string: item.time } : null,
              isLocalOnly: true
            }));
          }
        } catch (_) {}
      }

      function saveCache() {
        try {
          localStorage.setItem(
            store.TODOIST_CACHE_KEY,
            JSON.stringify({
              projects,
              tasks,
              updatedAt: Date.now()
            })
          );
        } catch (_) {}
      }

      async function todoistRequest(path, options = {}) {
        const token = getToken();
        if (!token) throw new Error("NO_TOKEN");

        const headers = {
          Authorization: `Bearer ${token}`,
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...(options.headers || {})
        };

        const res = await fetch(`${TODOIST_API_BASE}${path}`, {
          ...options,
          headers
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(`HTTP_${res.status}:${text}`);
        }

        if (res.status === 204) return null;
        return res.json();
      }

      function setSyncStatus(nextState, customLabel = "") {
        syncState = nextState;
        const badge = $("rem-sync-status");
        const tokenStatus = $("todoist-token-status");
        const ccSyncBtn = $("cc-sync-todoist-btn");

        const labels = {
          idle: getToken() ? "Todoist listo" : "Modo local (sin token)",
          syncing: "Sincronizando...",
          synced: "Sincronizado · Todoist",
          offline: "Sin conexión · Caché local",
          error: "Error de token o red"
        };

        const text = customLabel || labels[nextState] || labels.idle;
        if (badge) {
          badge.textContent = text;
          badge.dataset.state = nextState;
        }
        if (tokenStatus) {
          tokenStatus.textContent = text;
        }
        if (ccSyncBtn) {
          ccSyncBtn.classList.toggle("is-on", nextState === "synced" || nextState === "syncing");
        }
      }

      async function syncFromTodoist() {
        const token = getToken();
        if (!token) {
          setSyncStatus("idle");
          renderAll();
          return;
        }

        setSyncStatus("syncing");
        try {
          const [projRaw, tasksRaw] = await Promise.all([
            todoistRequest("/projects"),
            todoistRequest("/tasks")
          ]);

          projects = unwrapList(projRaw);
          tasks = unwrapList(tasksRaw).map((t) => ({
            ...t,
            id: String(t.id),
            project_id: String(t.project_id || ""),
            checked: Boolean(t.checked || t.is_completed)
          }));

          saveCache();
          setSyncStatus("synced");
          renderAll();
        } catch (err) {
          console.error("[KronoReminders:sync]", err);
          if (String(err.message).includes("HTTP_401") || String(err.message).includes("HTTP_403")) {
            setSyncStatus("error", "Token de Todoist inválido");
          } else {
            setSyncStatus("offline");
          }
          renderAll();
        }
      }

      function getPendingTasks() {
        return tasks.filter((t) => !t.checked);
      }

      function getScheduledTasks() {
        return getPendingTasks().filter((t) => Boolean(t.due && (t.due.date || t.due.datetime)));
      }

      window.KronoReminders = {
        getScheduledTasks() {
          return getScheduledTasks().map((task) => {
            const project = projects.find((item) => String(item.id) === String(task.project_id));
            return {
              id: String(task.id),
              content: String(task.content || "Recordatorio"),
              description: String(task.description || ""),
              due: task.due ? { ...task.due } : null,
              projectName: project?.name || "Recordatorios",
              priority: Number(task.priority) || 1
            };
          });
        }
      };

      function getHighPriorityTasks() {
        return getPendingTasks().filter((t) => Number(t.priority) >= 3);
      }

      function getProjectColor(proj, index = 0) {
        const colorName = String(proj?.color || "").toLowerCase();
        if (colorName.includes("green") || colorName.includes("mint") || colorName.includes("lime")) return "#30d158";
        if (colorName.includes("orange") || colorName.includes("yellow")) return "#ff9f0a";
        if (colorName.includes("purple") || colorName.includes("violet") || colorName.includes("grape")) return "#bf5af2";
        if (colorName.includes("red") || colorName.includes("berry") || colorName.includes("salmon")) return "#ff453a";
        if (colorName.includes("blue") || colorName.includes("sky") || colorName.includes("teal")) return "#007aff";
        return PROJECT_PALETTE[index % PROJECT_PALETTE.length].hex;
      }

      function getProjectEmoji(proj, index = 0) {
        const name = String(proj?.name || "").toLowerCase();
        if (name.includes("compra") || name.includes("super") || name.includes("grocer")) return "🛒";
        if (name.includes("salud") || name.includes("gym") || name.includes("well")) return "🧘";
        if (name.includes("tienda") || name.includes("shop") || name.includes("carpinter")) return "🛍️";
        if (name.includes("trabajo") || name.includes("oficina") || name.includes("umg")) return "💼";
        if (name.includes("casa") || name.includes("hogar")) return "🏠";
        return PROJECT_PALETTE[index % PROJECT_PALETTE.length].icon;
      }

      function getFilteredTasks() {
        const pending = getPendingTasks();
        if (activeView.type === "smart") {
          if (activeView.id === "scheduled") return getScheduledTasks();
          if (activeView.id === "priority") return getHighPriorityTasks();
          if (activeView.id === "today") {
            const today = todayIsoDate();
            return pending.filter((t) => t.due && String(t.due.date || "").startsWith(today));
          }
          return pending;
        }
        if (activeView.type === "project") {
          return pending.filter((t) => String(t.project_id) === String(activeView.id));
        }
        return pending;
      }

      function renderHomeWidgetAndBadge() {
        const pending = getPendingTasks();
        const badge = $("home-reminders-badge");
        if (badge) {
          badge.textContent = String(pending.length);
          badge.classList.toggle("hidden", pending.length === 0);
        }

        const widgetCount = $("hw-rem-count");
        if (widgetCount) {
          widgetCount.textContent = String(pending.length);
        }

        const widgetList = $("hw-rem-list");
        if (widgetList) {
          const topItems = pending.slice(0, 3);
          widgetList.innerHTML = topItems.length
            ? topItems
                .map((t) => {
                  const dueTxt = formatDueBadge(t.due, is24Hour());
                  return `
                    <li class="hw-rem-row" data-no-modal="true">
                      <button type="button" class="hw-rem-check" data-no-modal="true" data-quick-complete="${t.id}" aria-label="Completar tarea"></button>
                      <span class="hw-rem-title">${escapeHtml(t.content)}</span>
                      ${dueTxt ? `<small class="hw-rem-due">${escapeHtml(dueTxt)}</small>` : ""}
                    </li>`;
                })
                .join("")
            : `<li class="hw-rem-empty">Todo al día · Sin pendientes</li>`;
        }

        const ccCount = $("cc-rem-summary");
        if (ccCount) {
          ccCount.textContent = pending.length === 1 ? "1 pendiente" : `${pending.length} pendientes`;
        }
      }

      function renderSmartCardsAndLists() {
        const pending = getPendingTasks();
        const scheduled = getScheduledTasks();
        const priority = getHighPriorityTasks();

        const greenProject = projects.find((p) =>
          /compra|super|grocer|mandado/i.test(p.name || "")
        ) || projects[1] || null;
        const greenCount = greenProject
          ? pending.filter((t) => String(t.project_id) === String(greenProject.id)).length
          : 0;

        if ($("rem-count-scheduled")) $("rem-count-scheduled").textContent = String(scheduled.length);
        if ($("rem-count-green")) $("rem-count-green").textContent = String(greenCount);
        if ($("rem-label-green")) $("rem-label-green").textContent = greenProject ? greenProject.name : "Compras";
        if ($("rem-card-green") && greenProject) {
          $("rem-card-green").dataset.projectId = String(greenProject.id);
        }
        if ($("rem-count-priority")) $("rem-count-priority").textContent = String(priority.length);
        if ($("rem-count-all")) $("rem-count-all").textContent = String(pending.length);

        const listsContainer = $("rem-projects-list");
        if (listsContainer) {
          listsContainer.innerHTML = projects.length
            ? projects
                .map((proj, idx) => {
                  const count = pending.filter((t) => String(t.project_id) === String(proj.id)).length;
                  const hex = getProjectColor(proj, idx);
                  const emoji = getProjectEmoji(proj, idx);
                  const isActive = activeView.type === "project" && String(activeView.id) === String(proj.id);
                  return `
                    <button type="button" class="rem-list-row ${isActive ? "is-active" : ""}" data-select-project="${proj.id}">
                      <span class="rem-list-left">
                        <span class="rem-list-badge" style="background:${hex};">${emoji}</span>
                        <span class="rem-list-name">${escapeHtml(proj.name)}</span>
                      </span>
                      <span class="rem-list-count">${count}</span>
                    </button>`;
                })
                .join("")
            : `<div class="rem-empty-hint">${getToken() ? "No se encontraron listas en Todoist." : "Conecta tu API Token de Todoist en Ajustes para sincronizar tus listas."}</div>`;
        }

        const projectSelect = $("rem-input-project");
        if (projectSelect) {
          const prevVal = projectSelect.value;
          projectSelect.innerHTML = `<option value="">Bandeja de entrada</option>` +
            projects.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join("");
          if (activeView.type === "project") {
            projectSelect.value = String(activeView.id);
          } else if (prevVal) {
            projectSelect.value = prevVal;
          }
        }
      }

      function renderActiveTasks() {
        const titleEl = $("rem-active-list-title");
        if (titleEl) {
          titleEl.textContent = activeView.title;
          titleEl.style.color = activeView.accent || "#38bdf8";
        }

        const listEl = $("rem-tasks-list");
        if (!listEl) return;

        const visibleTasks = getFilteredTasks();
        const use24 = is24Hour();

        listEl.innerHTML = visibleTasks.length
          ? visibleTasks
              .map((t) => {
                const proj = projects.find((p) => String(p.project_id) === String(t.id) || String(p.id) === String(t.project_id));
                const dueLabel = formatDueBadge(t.due, use24);
                const prioClass = Number(t.priority) === 4 ? "is-p4" : Number(t.priority) === 3 ? "is-p3" : "";
                return `
                  <li class="rem-task-row ${prioClass}" data-task-id="${t.id}">
                    <button type="button" class="rem-check-circle ${prioClass}" data-complete-task="${t.id}" aria-label="Completar recordatorio"></button>
                    <div class="rem-task-body" data-edit-task="${t.id}">
                      <div class="rem-task-title">${escapeHtml(t.content)}</div>
                      ${t.description ? `<div class="rem-task-desc">${escapeHtml(t.description)}</div>` : ""}
                      <div class="rem-task-meta">
                        ${dueLabel ? `<span class="rem-task-tag is-due">📅 ${escapeHtml(dueLabel)}</span>` : ""}
                        ${proj ? `<span class="rem-task-tag">${escapeHtml(proj.name)}</span>` : ""}
                        ${Number(t.priority) >= 3 ? `<span class="rem-task-tag is-prio">! Alta</span>` : ""}
                      </div>
                    </div>
                    <button type="button" class="rem-task-del" data-delete-task="${t.id}" aria-label="Eliminar">✕</button>
                  </li>`;
              })
              .join("")
          : `<li class="rem-task-empty">No hay recordatorios en "${escapeHtml(activeView.title)}". Pulsa <strong>+</strong> para crear uno.</li>`;
      }

      function renderAll() {
        renderHomeWidgetAndBadge();
        renderSmartCardsAndLists();
        renderActiveTasks();
        system.emit("calendar:tasks-changed");
      }

      function escapeHtml(str) {
        return String(str || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      async function createTask({ content, dueDate, dueTime, priority, projectId }) {
        const cleanContent = content.trim();
        if (!cleanContent) return;

        const tempId = `temp-${Date.now()}`;
        let duePayload = null;
        if (dueDate && dueTime) {
          duePayload = { date: dueDate, datetime: `${dueDate}T${dueTime}:00` };
        } else if (dueDate) {
          duePayload = { date: dueDate };
        }

        const optimisticTask = {
          id: tempId,
          content: cleanContent,
          description: "",
          project_id: projectId || (projects[0] ? String(projects[0].id) : "local"),
          priority: Number(priority) || 1,
          checked: false,
          due: duePayload
        };

        tasks.unshift(optimisticTask);
        saveCache();
        renderAll();

        if (!getToken()) return;

        setSyncStatus("syncing");
        try {
          const body = {
            content: cleanContent,
            priority: Number(priority) || 1
          };
          if (projectId) body.project_id = String(projectId);
          if (dueDate && dueTime) {
            body.due_datetime = new Date(`${dueDate}T${dueTime}:00`).toISOString();
          } else if (dueDate) {
            body.due_date = dueDate;
          }

          const created = await todoistRequest("/tasks", {
            method: "POST",
            body: JSON.stringify(body)
          });

          if (created && created.id) {
            tasks = tasks.map((t) =>
              t.id === tempId
                ? {
                    ...created,
                    id: String(created.id),
                    project_id: String(created.project_id || ""),
                    checked: false
                  }
                : t
            );
            saveCache();
          }
          setSyncStatus("synced");
          renderAll();
        } catch (err) {
          console.error("[KronoReminders:create]", err);
          setSyncStatus("offline");
        }
      }

      async function completeTask(taskId) {
        const target = tasks.find((t) => String(t.id) === String(taskId));
        if (!target) return;

        tasks = tasks.map((t) => (String(t.id) === String(taskId) ? { ...t, checked: true } : t));
        saveCache();
        renderAll();

        if (!getToken() || String(taskId).startsWith("temp-")) return;

        setSyncStatus("syncing");
        try {
          await todoistRequest(`/tasks/${encodeURIComponent(taskId)}/close`, { method: "POST" });
          setSyncStatus("synced");
        } catch (err) {
          console.error("[KronoReminders:close]", err);
          setSyncStatus("offline");
        }
      }

      async function deleteTask(taskId) {
        tasks = tasks.filter((t) => String(t.id) !== String(taskId));
        saveCache();
        renderAll();

        if (!getToken() || String(taskId).startsWith("temp-")) return;

        setSyncStatus("syncing");
        try {
          await todoistRequest(`/tasks/${encodeURIComponent(taskId)}`, { method: "DELETE" });
          setSyncStatus("synced");
        } catch (err) {
          console.error("[KronoReminders:delete]", err);
          setSyncStatus("offline");
        }
      }

      async function editTaskContent(taskId) {
        const target = tasks.find((t) => String(t.id) === String(taskId));
        if (!target) return;
        const nextText = window.prompt("Editar recordatorio:", target.content);
        if (nextText === null) return;
        const trimmed = nextText.trim();
        if (!trimmed || trimmed === target.content) return;

        tasks = tasks.map((t) => (String(t.id) === String(taskId) ? { ...t, content: trimmed } : t));
        saveCache();
        renderAll();

        if (!getToken() || String(taskId).startsWith("temp-")) return;

        setSyncStatus("syncing");
        try {
          await todoistRequest(`/tasks/${encodeURIComponent(taskId)}`, {
            method: "POST",
            body: JSON.stringify({ content: trimmed })
          });
          setSyncStatus("synced");
        } catch (err) {
          console.error("[KronoReminders:update]", err);
          setSyncStatus("offline");
        }
      }

      async function createProject(name) {
        const clean = name.trim();
        if (!clean) return;

        if (!getToken()) {
          projects.push({ id: `local-proj-${Date.now()}`, name: clean, color: "blue" });
          saveCache();
          renderAll();
          return;
        }

        setSyncStatus("syncing");
        try {
          const created = await todoistRequest("/projects", {
            method: "POST",
            body: JSON.stringify({ name: clean })
          });
          if (created && created.id) {
            projects.push({ ...created, id: String(created.id) });
            saveCache();
          }
          setSyncStatus("synced");
          renderAll();
        } catch (err) {
          console.error("[KronoReminders:createProject]", err);
          setSyncStatus("offline");
        }
      }

      // Eventos de tarjetas inteligentes (Scheduled, Compras, Pendientes, Mis Tareas)
      document.querySelectorAll("[data-rem-smart]").forEach((card) => {
        card.addEventListener("click", () => {
          const smartId = card.getAttribute("data-rem-smart");
          if (smartId === "green" && card.dataset.projectId) {
            const proj = projects.find((p) => String(p.id) === String(card.dataset.projectId));
            activeView = {
              type: "project",
              id: String(card.dataset.projectId),
              title: proj ? proj.name : "Compras",
              accent: "#30d158"
            };
          } else {
            const titles = {
              scheduled: { title: "Programados", accent: "#ff453a" },
              priority: { title: "Prioritarios", accent: "#bf5af2" },
              all: { title: "Mis Tareas", accent: "#007aff" }
            };
            const meta = titles[smartId] || titles.all;
            activeView = { type: "smart", id: smartId, title: meta.title, accent: meta.accent };
          }
          renderAll();
        });
      });

      if ($("rem-projects-list")) {
        $("rem-projects-list").addEventListener("click", (e) => {
          const btn = e.target.closest("[data-select-project]");
          if (!btn) return;
          const projId = btn.getAttribute("data-select-project");
          const idx = projects.findIndex((p) => String(p.id) === String(projId));
          const proj = projects[idx];
          if (!proj) return;
          activeView = {
            type: "project",
            id: String(proj.id),
            title: proj.name,
            accent: getProjectColor(proj, idx)
          };
          renderAll();
        });
      }

      if ($("rem-toggle-new-btn")) {
        $("rem-toggle-new-btn").addEventListener("click", () => {
          isFormOpen = !isFormOpen;
          $("rem-new-form")?.classList.toggle("hidden", !isFormOpen);
          if (isFormOpen) $("rem-input-title")?.focus();
        });
      }

      if ($("rem-sync-btn")) {
        $("rem-sync-btn").addEventListener("click", () => syncFromTodoist());
      }

      if ($("rem-new-form")) {
        $("rem-new-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const title = $("rem-input-title")?.value || "";
          if (!title.trim()) return;
          const dueDate = $("rem-input-date")?.value || "";
          const dueTime = $("rem-input-time")?.value || "";
          const priority = $("rem-input-priority")?.value || "1";
          const projectId = $("rem-input-project")?.value || "";

          $("rem-input-title").value = "";
          isFormOpen = false;
          $("rem-new-form")?.classList.add("hidden");

          await createTask({ content: title, dueDate, dueTime, priority, projectId });
        });
      }

      if ($("rem-add-list-toggle")) {
        $("rem-add-list-toggle").addEventListener("click", () => {
          isNewListOpen = !isNewListOpen;
          $("rem-new-list-form")?.classList.toggle("hidden", !isNewListOpen);
          if (isNewListOpen) $("rem-new-list-name")?.focus();
        });
      }

      if ($("rem-new-list-form")) {
        $("rem-new-list-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const name = $("rem-new-list-name")?.value || "";
          if (!name.trim()) return;
          $("rem-new-list-name").value = "";
          isNewListOpen = false;
          $("rem-new-list-form")?.classList.add("hidden");
          await createProject(name);
        });
      }

      if ($("rem-tasks-list")) {
        $("rem-tasks-list").addEventListener("click", (e) => {
          const completeBtn = e.target.closest("[data-complete-task]");
          if (completeBtn) {
            completeTask(completeBtn.getAttribute("data-complete-task"));
            return;
          }
          const delBtn = e.target.closest("[data-delete-task]");
          if (delBtn) {
            deleteTask(delBtn.getAttribute("data-delete-task"));
            return;
          }
          const editArea = e.target.closest("[data-edit-task]");
          if (editArea) {
            editTaskContent(editArea.getAttribute("data-edit-task"));
          }
        });
      }

      if ($("hw-rem-list")) {
        $("hw-rem-list").addEventListener("click", (e) => {
          const quickBtn = e.target.closest("[data-quick-complete]");
          if (!quickBtn) return;
          e.stopPropagation();
          completeTask(quickBtn.getAttribute("data-quick-complete"));
        });
      }

      system.on("todoist:token-updated", () => syncFromTodoist());
      system.on("todoist:sync-requested", () => syncFromTodoist());
      system.on("prefs:changed", () => renderAll());
      system.on("system:reset", () => {
        projects = [];
        tasks = [];
        activeView = { type: "smart", id: "all", title: "Mis Tareas", accent: "#007aff" };
        setSyncStatus("idle");
        renderAll();
      });

      // Sincronización automática periódica cada 60 segundos si hay token
      setInterval(() => {
        if (getToken() && document.visibilityState === "visible") {
          syncFromTodoist();
        }
      }, 60000);

      loadCache();
      renderAll();
      syncFromTodoist();
    }
  });
})();