(() => {
  const STORAGE_KEY = "todo_app_tasks_v1";

  /** @type {{ id: string, text: string, completed: boolean }[]} */
  let tasks = loadTasks();
  let currentFilter = "all";

  const formEl = document.getElementById("todo-form");
  const inputEl = document.getElementById("todo-input");
  const listEl = document.getElementById("todo-list");
  const summaryEl = document.getElementById("task-summary");
  const emptyStateEl = document.getElementById("empty-state");
  const clearCompletedBtn = document.getElementById("clear-completed");
  const filterButtons = document.querySelectorAll(".filter-btn");

  function createId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.text === "string" &&
          typeof item.completed === "boolean"
      );
    } catch {
      return [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function addTask(rawText) {
    const text = rawText.trim();
    if (!text) return;
    tasks.push({ id: createId(), text, completed: false });
    saveTasks();
    render();
  }

  function toggleTask(id) {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    render();
  }

  function updateTaskText(id, rawText) {
    const text = rawText.trim();
    if (!text) {
      deleteTask(id);
      return;
    }
    tasks = tasks.map((task) => (task.id === id ? { ...task, text } : task));
    saveTasks();
    render();
  }

  function deleteTask(id) {
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    render();
  }

  function clearCompleted() {
    tasks = tasks.filter((task) => !task.completed);
    saveTasks();
    render();
  }

  function getFilteredTasks() {
    if (currentFilter === "active") {
      return tasks.filter((task) => !task.completed);
    }
    if (currentFilter === "completed") {
      return tasks.filter((task) => task.completed);
    }
    return tasks;
  }

  function startInlineEdit(li, task) {
    const textSpan = li.querySelector(".todo-text");
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "todo-edit-input";
    editInput.value = task.text;
    editInput.maxLength = 200;
    editInput.setAttribute("aria-label", "Edit task");

    let finished = false;
    const commit = () => {
      if (finished) return;
      finished = true;
      updateTaskText(task.id, editInput.value);
    };
    const cancel = () => {
      if (finished) return;
      finished = true;
      render();
    };

    editInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") commit();
      if (e.key === "Escape") cancel();
    });
    editInput.addEventListener("blur", commit);

    textSpan.replaceWith(editInput);
    editInput.focus();
    editInput.setSelectionRange(editInput.value.length, editInput.value.length);
  }

  function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = `todo-item${task.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.text}" as ${task.completed ? "active" : "completed"}`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const textSpan = document.createElement("span");
    textSpan.className = "todo-text";
    textSpan.textContent = task.text;
    textSpan.title = "Double-click to edit";
    textSpan.addEventListener("dblclick", () => startInlineEdit(li, task));

    const actions = document.createElement("div");
    actions.className = "todo-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-icon";
    editBtn.textContent = "Edit";
    editBtn.setAttribute("aria-label", `Edit "${task.text}"`);
    editBtn.addEventListener("click", () => startInlineEdit(li, task));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-icon btn-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    actions.append(editBtn, deleteBtn);
    li.append(checkbox, textSpan, actions);
    return li;
  }

  function render() {
    const visibleTasks = getFilteredTasks();
    listEl.replaceChildren(...visibleTasks.map(createTaskElement));

    const activeCount = tasks.filter((task) => !task.completed).length;
    const completedCount = tasks.length - activeCount;

    summaryEl.textContent = `${activeCount} ${activeCount === 1 ? "item" : "items"} left`;
    clearCompletedBtn.hidden = completedCount === 0;

    if (visibleTasks.length === 0) {
      emptyStateEl.hidden = false;
      if (tasks.length === 0) {
        emptyStateEl.textContent = "No tasks yet. Add one above!";
      } else if (currentFilter === "active") {
        emptyStateEl.textContent = "No active tasks.";
      } else {
        emptyStateEl.textContent = "No completed tasks.";
      }
    } else {
      emptyStateEl.hidden = true;
    }

    filterButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === currentFilter);
    });
  }

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    addTask(inputEl.value);
    inputEl.value = "";
    inputEl.focus();
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter || "all";
      render();
    });
  });

  clearCompletedBtn.addEventListener("click", clearCompleted);

  render();
})();
