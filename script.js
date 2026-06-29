const inputBox = document.getElementById("input-box");
const listContainer = document.getElementById("list-container")

const totalTasks = document.getElementById("total-tasks");
const completedTasks = document.getElementById("completed-tasks");
const remainingTasks = document.getElementById("remaining-tasks");

const searchInput = document.getElementById("search-input");

const clearAllBtn = document.getElementById("clear-all");

const dueDate = document.getElementById("due-date");
const dueTime = document.getElementById("due-time");

const prioritySelect  = document.getElementById("priority-select");
const emptyState = document.getElementById("empty-state");

let currentFilter = "all";
// enter pressed function
const inputs = document.querySelectorAll("#input-box, #due-date, #due-time");
inputs.forEach(input => {
    input.addEventListener("keydown", function(event) {
        if (event.key === "Enter") {
            event.preventDefault();
            addTask();
        }
    });
});

//JSON-based localStorage
function loadTasks() {
    try {
        return JSON.parse(localStorage.getItem("tasks")) || [];
    } catch {
        return [];
    }
}
function saveTasks(tasks) {
    localStorage.setItem("tasks", JSON.stringify(tasks));
}
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// render
function isOverdue(task) {
    if (!task.date || task.completed) return false;
    const due = new Date(`${task.date}${task.time ? "T" + task.time : "T23:59"}`);
    return due < new Date();
}
function priorityLabel(p) {
    const map = { high: "🔴 High", medium: "🟡 Medium", low: "🟢 Low" };
    return map[p] || "🟢 Low";
}
function renderTasks() {
    const tasks  = loadTasks();
    const filter = currentFilter;
    const search = searchInput.value.toLowerCase().trim();
    listContainer.innerHTML = "";
    const filtered = tasks.filter(task => {
        const matchSearch = task.text.toLowerCase().includes(search);
        let   matchFilter = true;
        if (filter === "active")    matchFilter = !task.completed;
        if (filter === "completed") matchFilter =  task.completed;
        if (filter === "high")      matchFilter =  task.priority === "high";
        if (filter === "medium")    matchFilter =  task.priority === "medium";
        if (filter === "low")       matchFilter =  task.priority === "low";
        return matchSearch && matchFilter;
    });
    filtered.forEach(task => {
        const li = document.createElement("li");
        li.dataset.id = task.id;
        if (task.completed) li.classList.add("checked");
        if (isOverdue(task)) li.classList.add("overdue");
 
        li.innerHTML = `
            <div class="task-content">
                <span class="task-text">${escapeHtml(task.text)}</span>
                <small class="due-info">📅 ${task.date || "No Date"} ${task.time || ""}</small>
                <span class="priority-badge ${task.priority}">${priorityLabel(task.priority)}</span>
            </div>
            <i class="edit-btn" title="Edit task">✏️</i>
            <span class="delete-btn" title="Delete task">×</span>
        `;
        listContainer.appendChild(li);
    });
 
    updateStats(tasks);
    updateEmptyState(filtered.length);
}
function escapeHtml(str) {
    return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}
function updateEmptyState(count) {
    emptyState.style.display = count === 0 ? "block" : "none";
}
function addTask() {
    const text = inputBox.value.trim();
    if (!text) { alert("You must write something!"); return; }
 
    const tasks = loadTasks();
    tasks.push({
        id:        generateId(),
        text:      text,
        date:      dueDate.value,
        time:      dueTime.value,
        priority:  prioritySelect.value,
        completed: false,
    });
    saveTasks(tasks);
 
    inputBox.value = "";
    dueDate.value  = "";
    dueTime.value  = "";
    prioritySelect.value = "medium";
 
    renderTasks();
}

 
listContainer.addEventListener("click", function(e) {
    const li = e.target.closest("li");
    if (!li) return;
    const id = li.dataset.id;
    const tasks = loadTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    if (e.target.classList.contains("edit-btn")) {
        const newText = prompt("Edit Task", task.text);
        if (newText !== null && newText.trim() !== "") {
            task.text = newText.trim();
            saveTasks(tasks);
            renderTasks();
        }
        return;
    }
 

    if (e.target.classList.contains("delete-btn")) {
        tasks.splice(tasks.indexOf(task), 1);
        saveTasks(tasks);
        renderTasks();
        return;
    }
 
    // Toggle complete 
    task.completed = !task.completed;
    saveTasks(tasks);
    renderTasks();
});

//filter tabs
document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", function() {
        document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
        this.classList.add("active");
        currentFilter = this.dataset.filter;
        renderTasks();
    });
});

searchInput.addEventListener("keyup", renderTasks);

clearAllBtn.addEventListener("click", function() {
    if (confirm("Are you sure you want to delete all tasks?")) {
        saveTasks([]);
        renderTasks();
    }
});

function updateStats(tasks) {
    const total     = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const remaining = total - completed;
 
    totalTasks.innerText     = total;
    completedTasks.innerText = completed;
    remainingTasks.innerText = remaining;
 
    clearAllBtn.style.display = total === 0 ? "none" : "block";
}

new Sortable(listContainer, {
    animation: 150,
    onEnd: function () {
        // saveData();
         // Re-sync task order in localStorage to match DOM order
        const tasks      = loadTasks();
        const newOrder   = [...listContainer.querySelectorAll("li")].map(li => li.dataset.id);
        const reordered  = newOrder.map(id => tasks.find(t => t.id === id)).filter(Boolean);
 
        // Keep any tasks not currently rendered (filtered out) at the end
        const rendered   = new Set(newOrder);
        const rest       = tasks.filter(t => !rendered.has(t.id));
        saveTasks([...reordered, ...rest]);
    }
});

renderTasks();