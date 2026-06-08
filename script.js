const STORAGE_KEY = "kanbanBoard";
const THEME_KEY = "kanbanTheme";
const boardData = { todo: [], doing: [], done: [] };
let currentColumn = "todo";

const taskModal = document.getElementById("taskModal");
const taskInput = document.getElementById("taskInput");
const prioritySelect = document.getElementById("prioritySelect");
const progressBar = document.getElementById("progressBar");
const progressPercent = document.getElementById("progressPercent");
const subtitle = document.getElementById("subtitle");

function createId() {
  return crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2, 10);
}

function openModal(columnId) {
  currentColumn = columnId;
  taskInput.value = "";
  prioritySelect.value = "medium";
  taskModal.style.display = "grid";
  taskModal.setAttribute("aria-hidden", "false");
  taskInput.focus();
}

function closeModal() {
  taskModal.style.display = "none";
  taskModal.setAttribute("aria-hidden", "true");
}

function saveTask() {
  const title = taskInput.value.trim();
  if (!title) {
    taskInput.focus();
    return;
  }

  const task = {
    id: createId(),
    title,
    priority: prioritySelect.value,
  };

  boardData[currentColumn].push(task);
  renderBoard();
  persistBoard();
  closeModal();
}

function createTaskElement(task) {
  const taskCard = document.createElement("div");
  taskCard.className = `task ${task.priority}`;
  taskCard.draggable = true;
  taskCard.dataset.taskId = task.id;
  taskCard.innerHTML = `
    <div class="task-body">
      <span class="task-title">${task.title}</span>
      <span class="task-priority">${task.priority}</span>
    </div>
    <button type="button" class="delete-btn" aria-label="Delete task">×</button>
  `;

  taskCard.addEventListener("dragstart", onDragStart);
  taskCard.addEventListener("dblclick", () => editTask(taskCard));
  taskCard.querySelector(".delete-btn").addEventListener("click", () => removeTask(task.id));

  return taskCard;
}

function renderBoard() {
  Object.keys(boardData).forEach(columnId => {
    const container = document.querySelector(`#${columnId} .task-container`);
    container.innerHTML = "";
    boardData[columnId].forEach(task => container.appendChild(createTaskElement(task)));
  });
  updateProgress();
}

function persistBoard() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(boardData));
}

function loadBoard() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && typeof saved === "object") {
    Object.assign(boardData, saved);
  }
  renderBoard();
}

function removeTask(id) {
  Object.keys(boardData).forEach(column => {
    boardData[column] = boardData[column].filter(task => task.id !== id);
  });
  persistBoard();
  renderBoard();
}

function updateProgress() {
  const total = Object.values(boardData).flat().length;
  const done = boardData.done.length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  progressBar.style.width = `${percent}%`;
  progressPercent.textContent = `${percent}%`;
}

function onDragStart(event) {
  const taskCard = event.currentTarget;
  event.dataTransfer.setData("text/plain", taskCard.dataset.taskId);
  event.dataTransfer.effectAllowed = "move";
}

function onDrop(event) {
  event.preventDefault();
  const taskId = event.dataTransfer.getData("text/plain");
  const columnId = event.currentTarget.dataset.column;
  if (!taskId || !columnId) return;

  let movedTask = null;

  Object.keys(boardData).forEach(column => {
    const index = boardData[column].findIndex(task => task.id === taskId);
    if (index !== -1) {
      movedTask = boardData[column].splice(index, 1)[0];
    }
  });

  if (movedTask) {
    boardData[columnId].push(movedTask);
    persistBoard();
    renderBoard();
  }
}

function onDragOver(event) {
  event.preventDefault();
  event.currentTarget.classList.add("drag-over");
}

function onDragLeave(event) {
  event.currentTarget.classList.remove("drag-over");
}

function editTask(taskCard) {
  const taskId = taskCard.dataset.taskId;
  const columnId = taskCard.closest(".column").id;
  const task = boardData[columnId].find(item => item.id === taskId);
  if (!task) return;

  const input = document.createElement("input");
  input.type = "text";
  input.value = task.title;
  input.className = "edit-input";
  taskCard.querySelector(".task-body").replaceWith(input);
  input.focus();

  input.addEventListener("blur", () => finishTaskEdit(taskCard, task, input));
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") input.blur();
  });
}

function finishTaskEdit(taskCard, task, input) {
  task.title = input.value.trim() || task.title;
  persistBoard();
  renderBoard();
}

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme() {
  applyTheme(document.body.classList.contains("dark") ? "light" : "dark");
}

function bindEvents() {
  document.querySelectorAll(".add-task-btn").forEach(button => {
    button.addEventListener("click", () => openModal(button.dataset.column));
  });

  document.querySelectorAll(".task-container").forEach(container => {
    container.addEventListener("dragover", onDragOver);
    container.addEventListener("dragleave", onDragLeave);
    container.addEventListener("drop", event => {
      onDrop(event);
      event.currentTarget.classList.remove("drag-over");
    });
  });

  document.querySelector(".close").addEventListener("click", closeModal);
  document.getElementById("cancelTaskBtn").addEventListener("click", closeModal);
  document.getElementById("saveTaskBtn").addEventListener("click", saveTask);
  document.getElementById("themeToggle").addEventListener("click", toggleTheme);

  taskModal.addEventListener("click", event => {
    if (event.target === taskModal) closeModal();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && taskModal.style.display === "grid") closeModal();
  });
}

window.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(savedTheme);
  loadBoard();
  subtitle.textContent = "Organize tasks efficiently with drag & drop.";
});

