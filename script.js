
const STORAGE_KEY = "taskflow_productivity_tasks";

const taskForm = document.getElementById("taskForm");
const taskModal = document.getElementById("taskModal");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");

let tasks = loadTasks();
let currentView = "all";
let toastTimer;

// DATE HELPERS
function getTodayString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return "No due date";

  const date = new Date(dateString + "T00:00:00");

  if (Number.isNaN(date.getTime())) return "No due date";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

// LOAD TASKS FROM LOCAL STORAGE
function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(task =>
      task &&
      typeof task.id === "string" &&
      typeof task.title === "string" &&
      typeof task.completed === "boolean" &&
      typeof task.dueDate === "string"
    ).map(task => ({
      ...task,
      description: typeof task.description === "string" ? task.description : "",
      category: typeof task.category === "string" ? task.category : "Other",
      priority: ["high", "medium", "low"].includes(task.priority)
        ? task.priority
        : "medium",
      completedAt: task.completedAt || null,
      createdAt: task.createdAt || new Date().toISOString()
    }));
  } catch (error) {
    console.error("Error loading tasks:", error);
    return [];
  }
}

// SAVE TASKS
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    showToast("Unable to save tasks. Check browser storage.");
    return false;
  }
}

// MODAL
function openModal() {
  document.getElementById("taskDate").min = getTodayString();
  taskModal.classList.add("show");
  document.getElementById("taskTitle").focus();
}

function closeModal() {
  taskModal.classList.remove("show");
  taskForm.reset();
  document.getElementById("taskDate").min = getTodayString();
}

document.getElementById("openModal").addEventListener("click", openModal);
document.getElementById("emptyAddBtn").addEventListener("click", openModal);
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

taskModal.addEventListener("click", event => {
  if (event.target === taskModal) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && taskModal.classList.contains("show")) {
    closeModal();
  }
});

// ADD TASK
taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const title = document.getElementById("taskTitle").value.trim();
  const description = document.getElementById("taskDescription").value.trim();
  const category = document.getElementById("taskCategory").value;
  const priority = document.getElementById("taskPriority").value;
  const dueDate = document.getElementById("taskDate").value;

  if (!title || !dueDate) {
    showToast("Please fill in all required fields.");
    return;
  }

  if (dueDate < getTodayString()) {
    showToast("Please select today or a future date.");
    return;
  }

  const newTask = {
    id: crypto.randomUUID(),
    title,
    description,
    category,
    priority,
    dueDate,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null
  };

  tasks.unshift(newTask);

  if (!saveTasks()) {
    tasks.shift();
    return;
  }

  closeModal();
  renderTasks();
  showToast("Your task has been saved!");
});

// NAVIGATION
document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    currentView = button.dataset.view;

    document.querySelectorAll(".nav-item").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");
    searchInput.value = "";

    renderTasks();
  });
});

// FILTER TASKS
function getVisibleTasks() {
  const today = getTodayString();

  let filtered = tasks.filter(task => {
    switch (currentView) {
      case "today":
        return !task.completed && task.dueDate === today;

      case "upcoming":
        return !task.completed && task.dueDate > today;

      case "completed":
        return task.completed;

      case "history":
        return task.completed || (!task.completed && task.dueDate < today);

      default:
        return true;
    }
  });

  const search = searchInput.value.trim().toLowerCase();

  if (search) {
    filtered = filtered.filter(task =>
      task.title.toLowerCase().includes(search) ||
      task.description.toLowerCase().includes(search) ||
      task.category.toLowerCase().includes(search)
    );
  }

  return filtered;
}

// RENDER TASKS
function renderTasks() {
  updateStatistics();

  const visibleTasks = getVisibleTasks();

  const headings = {
    all: ["My Tasks", "Your Tasks", "Manage and organise all your work."],
    today: ["Today", "Today's Tasks", "Focus on what needs to be done today."],
    upcoming: ["Upcoming", "Upcoming Tasks", "Plan ahead and prepare for what is next."],
    completed: ["Completed", "Completed Tasks", "Review the tasks you have finished."],
    history: ["Previous Tasks", "Task History", "View completed and overdue tasks."]
  };

  document.getElementById("pageTitle").textContent = headings[currentView][0];
  document.getElementById("sectionTitle").textContent = headings[currentView][1];
  document.getElementById("sectionDescription").textContent = headings[currentView][2];

  document.getElementById("taskCountLabel").textContent =
    `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"}`;

  taskList.replaceChildren();

  emptyState.style.display = visibleTasks.length ? "none" : "block";

  visibleTasks.forEach(task => {
    const card = document.createElement("article");
    card.className = `task-card ${task.completed ? "completed" : ""}`;

    const main = document.createElement("div");
    main.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", "Mark task completed");

    checkbox.addEventListener("change", () => toggleTask(task.id));

    const info = document.createElement("div");
    info.className = "task-info";

    const title = document.createElement("h3");
    title.textContent = task.title;

    const description = document.createElement("p");
    description.textContent = task.description || "No description added.";

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const category = document.createElement("span");
    category.className = "tag";
    category.textContent = task.category;

    const priority = document.createElement("span");
    priority.className = `tag priority-${task.priority}`;
    priority.textContent =
      task.priority.charAt(0).toUpperCase() +
      task.priority.slice(1) + " Priority";

    const due = document.createElement("div");
    due.className = "due-date";
    due.textContent = `Due: ${formatDate(task.dueDate)}`;

    meta.append(category, priority);
    info.append(title, description, meta, due);
    main.append(checkbox, info);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", "Delete task");

    deleteButton.addEventListener("click", () => deleteTask(task.id));

    card.append(main, deleteButton);
    taskList.append(card);
  });
}

// COMPLETE / REOPEN TASK
function toggleTask(id) {
  const task = tasks.find(item => item.id === id);

  if (!task) return;

  const oldCompleted = task.completed;
  const oldCompletedAt = task.completedAt;

  task.completed = !task.completed;
  task.completedAt = task.completed ? new Date().toISOString() : null;

  if (!saveTasks()) {
    task.completed = oldCompleted;
    task.completedAt = oldCompletedAt;
    renderTasks();
    return;
  }

  renderTasks();

  showToast(task.completed ? "Task completed successfully!" : "Task reopened.");
}

// DELETE TASK
function deleteTask(id) {
  if (!confirm("Are you sure you want to delete this task?")) return;

  const oldTasks = tasks;
  tasks = tasks.filter(task => task.id !== id);

  if (!saveTasks()) {
    tasks = oldTasks;
    renderTasks();
    return;
  }

  renderTasks();
  showToast("Task deleted.");
}

// STATISTICS
function updateStatistics() {
  const completed = tasks.filter(task => task.completed).length;
  const active = tasks.length - completed;

  document.getElementById("totalTasks").textContent = tasks.length;
  document.getElementById("activeTasks").textContent = active;
  document.getElementById("completedTasks").textContent = completed;
  document.getElementById("allCount").textContent = tasks.length;
}

// SEARCH
searchInput.addEventListener("input", renderTasks);

// CLEAR COMPLETED TASKS
document.getElementById("clearCompleted").addEventListener("click", () => {
  const completedCount = tasks.filter(task => task.completed).length;

  if (completedCount === 0) {
    showToast("No completed tasks to clear.");
    return;
  }

  if (!confirm("Delete all completed tasks permanently?")) return;

  const oldTasks = tasks;
  tasks = tasks.filter(task => !task.completed);

  if (!saveTasks()) {
    tasks = oldTasks;
    renderTasks();
    return;
  }

  renderTasks();
  showToast("Completed tasks cleared.");
});

// TOAST NOTIFICATION
function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// CURRENT DATE
document.getElementById("currentDate").textContent =
  new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

// INITIALISE APP
renderTasks();
