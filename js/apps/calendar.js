(function () {
  "use strict";

  const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const EVENT_COLORS = ["#ff6268", "#8496ff", "#e7ae55", "#c285d8", "#68bd91", "#ed8d82"];

  function dateKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function taskDateKey(task) {
    const due = task.due || {};
    const value = String(due.date || due.datetime || "");
    const match = value.match(/^\d{4}-\d{2}-\d{2}/);
    return match ? match[0] : null;
  }

  function capitalize(value) {
    return value ? value[0].toLocaleUpperCase("es") + value.slice(1) : "";
  }

  window.KronoSystem.registerApp({
    name: "calendar",
    init({ $, store, system }) {
      let displayedMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      let selectedDate = new Date();
      let taskById = new Map();

      const monthLabel = $("calendar-month-label");
      const monthContext = $("calendar-month-context");
      const monthSummary = $("calendar-month-summary");
      const calendarGrid = $("calendar-grid");
      const agendaTitle = $("calendar-agenda-title");
      const agendaEvents = $("calendar-agenda-events");
      const calendarMain = $("calendar-main");
      const eventDetail = $("calendar-event-detail");

      function getTasks() {
        const tasks = window.KronoReminders?.getScheduledTasks?.() || [];
        return tasks.map((task, index) => ({
          ...task,
          dateKey: taskDateKey(task),
          color: Number(task.priority) >= 4
            ? "#c285d8"
            : Number(task.priority) >= 3
            ? "#e7ae55"
            : EVENT_COLORS[index % EVENT_COLORS.length]
        })).filter((task) => task.dateKey);
      }

      function getMonthName(date) {
        return capitalize(new Intl.DateTimeFormat("es", {
          month: "long",
          year: "numeric"
        }).format(date));
      }

      function formatTime(task) {
        const due = task.due || {};
        if (due.datetime) {
          const date = new Date(due.datetime);
          if (!Number.isNaN(date.getTime())) {
            return date.toLocaleTimeString("es", {
              hour: "numeric",
              minute: "2-digit",
              hour12: !Boolean(store.getPrefs().use24Hour)
            });
          }
        }
        return due.string || "Todo el día";
      }

      function renderCalendar() {
        if (!calendarGrid) return;
        const tasks = getTasks();
        const year = displayedMonth.getFullYear();
        const month = displayedMonth.getMonth();
        const firstWeekday = new Date(year, month, 1).getDay();
        const monthStart = new Date(year, month, 1 - firstWeekday);
        const todayKey = dateKey(new Date());
        const selectedKey = dateKey(selectedDate);
        const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
        const monthTaskCount = tasks.filter((task) => task.dateKey.startsWith(monthKey)).length;

        if (monthLabel) monthLabel.textContent = getMonthName(displayedMonth);
        if (monthContext) monthContext.textContent = `${String(month + 1).padStart(2, "0")} / ${year}`;
        if (monthSummary) {
          monthSummary.textContent = `${monthTaskCount} ${monthTaskCount === 1 ? "recordatorio" : "recordatorios"} programados`;
        }
        calendarGrid.setAttribute("aria-label", `Calendario de ${getMonthName(displayedMonth)}`);
        calendarGrid.replaceChildren();

        for (let index = 0; index < 42; index += 1) {
          const date = new Date(year, month, 1 - firstWeekday + index);
          const key = dateKey(date);
          const dayTasks = tasks.filter((task) => task.dateKey === key);
          const button = document.createElement("button");
          button.type = "button";
          button.className = "calendar-day";
          button.setAttribute("role", "gridcell");
          button.setAttribute("aria-selected", String(key === selectedKey));
          button.setAttribute("aria-label", `${capitalize(new Intl.DateTimeFormat("es", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
          }).format(date))}, ${dayTasks.length} ${dayTasks.length === 1 ? "recordatorio" : "recordatorios"}`);
          button.dataset.calendarDate = key;
          button.classList.toggle("is-outside-month", date.getMonth() !== month);
          button.classList.toggle("is-today", key === todayKey);
          button.classList.toggle("is-selected", key === selectedKey);

          const number = document.createElement("span");
          number.className = "calendar-day-number";
          number.textContent = String(date.getDate());
          button.appendChild(number);

          const markers = document.createElement("span");
          markers.className = "calendar-day-events";
          dayTasks.slice(0, 2).forEach((task) => {
            const chip = document.createElement("span");
            chip.className = "calendar-event-chip";
            chip.style.setProperty("--calendar-event-color", task.color);
            chip.textContent = task.content;
            chip.title = task.content;
            markers.appendChild(chip);
          });
          if (dayTasks.length > 2) {
            const overflow = document.createElement("span");
            overflow.className = "calendar-day-overflow";
            overflow.textContent = `+${dayTasks.length - 2}`;
            markers.appendChild(overflow);
          }
          button.appendChild(markers);
          calendarGrid.appendChild(button);
        }
      }

      function renderAgenda() {
        if (!agendaEvents) return;
        const tasks = getTasks().filter((task) => task.dateKey === dateKey(selectedDate));
        taskById = new Map(tasks.map((task) => [task.id, task]));
        if (agendaTitle) {
          agendaTitle.textContent = capitalize(new Intl.DateTimeFormat("es", {
            weekday: "long",
            day: "numeric",
            month: "long"
          }).format(selectedDate));
        }
        agendaEvents.replaceChildren();

        if (!tasks.length) {
          const empty = document.createElement("div");
          empty.className = "calendar-empty";
          const message = document.createElement("p");
          message.textContent = "No hay recordatorios programados para este día.";
          const addButton = document.createElement("button");
          addButton.type = "button";
          addButton.className = "calendar-add-btn";
          addButton.dataset.closeModal = "modal-dashboard";
          addButton.dataset.openModal = "modal-reminders";
          addButton.textContent = "Crear recordatorio";
          empty.append(message, addButton);
          agendaEvents.appendChild(empty);
          return;
        }

        tasks.forEach((task) => {
          const eventButton = document.createElement("button");
          eventButton.type = "button";
          eventButton.className = "calendar-event-item";
          eventButton.dataset.calendarEventId = task.id;

          const color = document.createElement("span");
          color.className = "calendar-event-color";
          color.style.backgroundColor = task.color;

          const body = document.createElement("span");
          body.className = "calendar-event-body";
          const title = document.createElement("strong");
          title.textContent = task.content;
          const meta = document.createElement("span");
          meta.textContent = `${formatTime(task)} · ${task.projectName}`;
          body.append(title, meta);

          const arrow = document.createElement("span");
          arrow.className = "calendar-event-arrow";
          arrow.setAttribute("aria-hidden", "true");
          arrow.textContent = "›";
          eventButton.append(color, body, arrow);
          agendaEvents.appendChild(eventButton);
        });
      }

      function renderAll() {
        renderCalendar();
        renderAgenda();
      }

      function showTaskDetail(task) {
        if (!task || !eventDetail || !calendarMain) return;
        $("calendar-detail-title").textContent = task.content;
        $("calendar-detail-time").textContent = `${formatTime(task)} · ${capitalize(new Intl.DateTimeFormat("es", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric"
        }).format(selectedDate))}`;
        $("calendar-detail-description").textContent = task.description || "Sin descripción adicional.";
        $("calendar-detail-project").textContent = task.projectName;
        $("calendar-detail-priority").textContent = Number(task.priority) >= 4
          ? "Prioridad urgente"
          : Number(task.priority) >= 3
          ? "Prioridad alta"
          : "Programado";
        $("calendar-detail-color").style.backgroundColor = task.color;
        calendarMain.classList.add("hidden");
        eventDetail.classList.remove("hidden");
      }

      function showAgenda() {
        eventDetail?.classList.add("hidden");
        calendarMain?.classList.remove("hidden");
      }

      function moveMonth(delta) {
        const nextMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + delta, 1);
        const day = Math.min(
          selectedDate.getDate(),
          new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()
        );
        displayedMonth = nextMonth;
        selectedDate = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day);
        showAgenda();
        renderAll();
      }

      $("calendar-prev-month")?.addEventListener("click", () => moveMonth(-1));
      $("calendar-next-month")?.addEventListener("click", () => moveMonth(1));
      $("calendar-today-btn")?.addEventListener("click", () => {
        selectedDate = new Date();
        displayedMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        showAgenda();
        renderAll();
      });
      $("calendar-detail-back")?.addEventListener("click", showAgenda);

      calendarGrid?.addEventListener("click", (event) => {
        const button = event.target.closest("[data-calendar-date]");
        if (!button) return;
        const [year, month, day] = button.dataset.calendarDate.split("-").map(Number);
        selectedDate = new Date(year, month - 1, day);
        showAgenda();
        renderAll();
      });

      agendaEvents?.addEventListener("click", (event) => {
        const button = event.target.closest("[data-calendar-event-id]");
        if (!button) return;
        showTaskDetail(taskById.get(button.dataset.calendarEventId));
      });

      system.on("calendar:tasks-changed", renderAll);
      system.on("system:reset", renderAll);
      renderAll();
    }
  });
})();
