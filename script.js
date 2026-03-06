// --- CONFIG & STATE ---
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let stats = JSON.parse(localStorage.getItem('taskStats')) || {}; 
let presets = JSON.parse(localStorage.getItem('taskPresets')) || [];
let theme = localStorage.getItem('theme') || 'light';

const TIERS = [
    { name: 'Bronze', threshold: 10, shield: '🪵', weapon: '🔪', class: 'tier-bronze' },
    { name: 'Silver', threshold: 25, shield: '🔘', weapon: '⚔️', class: 'tier-silver' },
    { name: 'Gold', threshold: 50, shield: '🟡', weapon: '🗡️', class: 'tier-gold' },
    { name: 'Diamond', threshold: 100, shield: '💎', weapon: '🪓', class: 'tier-diamond' },
    { name: 'GOAT', threshold: 1000, shield: '👑', weapon: '🌌', class: 'tier-goat' }
];

// --- THEME ---
function initTheme() {
    document.body.setAttribute('data-theme', theme);
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.innerHTML = theme === 'dark' ? '☀️' : '🌙';
}
function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', theme);
    initTheme();
}

// --- PERSISTENCE ---
function save() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('taskStats', JSON.stringify(stats));
    localStorage.setItem('taskPresets', JSON.stringify(presets));
}

// --- TOAST ---
function showToast(msg) {
    const container = document.getElementById('toast-container') || document.body;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// --- UTILS ---
function formatDateTime(dateStr, timeStr) {
    const time = timeStr || '23:59';
    return new Date(`${dateStr}T${time}`);
}
function getTimeRemaining(targetDate) {
    const total = Date.parse(targetDate) - Date.parse(new Date());
    const seconds = Math.floor((total / 1000) % 60);
    const minutes = Math.floor((total / 1000 / 60) % 60);
    const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
    const days = Math.floor(total / (1000 * 60 * 60 * 24));
    return { total, days, hours, minutes, seconds };
}

// --- ANIMATION: CONFETTI ---
function createConfetti(x, y) {
    for (let i = 0; i < 30; i++) {
        const c = document.createElement('div');
        c.className = 'confetti';
        c.style.left = x + 'px';
        c.style.top = y + 'px';
        c.style.backgroundColor = `hsl(${Math.random() * 360}, 70%, 60%)`;
        document.body.appendChild(c);

        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 5 + 2;
        const vx = Math.cos(angle) * velocity;
        const vy = Math.sin(angle) * velocity;

        let curX = x;
        let curY = y;
        let opacity = 1;

        const anim = setInterval(() => {
            curX += vx;
            curY += vy + 0.5; // gravity
            opacity -= 0.02;
            c.style.left = curX + 'px';
            c.style.top = curY + 'px';
            c.style.opacity = opacity;
            if (opacity <= 0) {
                clearInterval(anim);
                c.remove();
            }
        }, 20);
    }
}

// --- ADD PAGE LOGIC ---
const addForm = document.getElementById('add-task-form');
if (addForm) {
    const dateInput = document.getElementById('date-input');
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);
    dateInput.value = today;

    const recurrenceType = document.getElementById('recurrence-type');
    const weeklyOptions = document.getElementById('weekly-options');
    const recurOptions = document.getElementById('recurrence-options');
    
    recurrenceType.addEventListener('change', (e) => {
        recurOptions.style.display = e.target.value === 'none' ? 'none' : 'block';
        weeklyOptions.style.display = e.target.value === 'weekly' ? 'block' : 'none';
        recurOptions.classList.toggle('active', e.target.value !== 'none');
    });

    const taskInput = document.getElementById('task-input');
    const list = document.getElementById('autocomplete-list');
    taskInput.addEventListener('input', function() {
        const val = this.value.toLowerCase();
        list.innerHTML = '';
        if (!val) return;
        Object.keys(stats).filter(k => k.toLowerCase().includes(val)).forEach(match => {
            const div = document.createElement('div');
            div.className = 'autocomplete-item';
            div.innerHTML = `<span>📝 ${match}</span> <small>Done: ${stats[match]}</small>`;
            div.onclick = () => { taskInput.value = match; list.innerHTML = ''; };
            list.appendChild(div);
        });
    });

    addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        const desc = document.getElementById('desc-input').value.trim();
        const priority = parseInt(document.getElementById('priority-input').value);
        const dateVal = document.getElementById('date-input').value;
        const timeVal = document.getElementById('time-input').value;
        const rType = recurrenceType.value;
        let rDays = [];
        if (rType === 'weekly') document.querySelectorAll('#weekly-options input:checked').forEach(cb => rDays.push(parseInt(cb.value)));

        tasks.push({
            id: Date.now(),
            text, desc, priority,
            dueDate: formatDateTime(dateVal, timeVal).toISOString(),
            recurrence: { type: rType, days: rDays },
            completed: false, completedDate: null
        });
        save();
        window.location.href = 'index.html';
    });

    renderPresets();

    // Check for template selected from templates.html
    const pending = JSON.parse(localStorage.getItem('pendingTemplate'));
    if (pending) {
        setTimeout(() => {
            fillQuickQuest(pending.name, pending.desc, pending.priority);
            localStorage.removeItem('pendingTemplate');
        }, 300);
    }
}

// --- PRESETS ---
function saveAsPreset() {
    const text = document.getElementById('task-input').value.trim();
    const desc = document.getElementById('desc-input').value.trim();
    const priority = parseInt(document.getElementById('priority-input').value);
    if (!text) return showToast("Enter a name first!");
    
    presets = presets.filter(p => p.text !== text);
    presets.push({ text, desc, priority });
    save();
    renderPresets();
    showToast("Preset Saved!");
}

function renderPresets() {
    const container = document.getElementById('preset-list');
    if (!container) return;
    container.innerHTML = presets.length ? '' : '<p style="font-size:0.8rem; opacity:0.5;">No presets saved yet.</p>';
    presets.forEach((p, idx) => {
        const div = document.createElement('div');
        div.className = 'preset-card';
        div.innerHTML = `
            <div><strong>${p.text}</strong><br><small>${p.desc || ''}</small></div>
            <button onclick="deletePreset(${idx})" style="background:none; border:none; color:var(--accent); cursor:pointer;">×</button>
        `;
        div.onclick = (e) => {
            if (e.target.tagName !== 'BUTTON') {
                document.getElementById('task-input').value = p.text;
                document.getElementById('desc-input').value = p.desc || '';
                document.getElementById('priority-input').value = p.priority;
            }
        };
        container.appendChild(div);
    });
}

let scrollInterval;
function startScroll(direction) {
    const row = document.getElementById('quick-row');
    if (!row) return;
    scrollInterval = setInterval(() => {
        row.scrollLeft += direction * 10;
    }, 16);
}
function stopScroll() {
    clearInterval(scrollInterval);
}

function fillQuickQuest(name, desc, priority) {
    const nameInput = document.getElementById('task-input');
    const descInput = document.getElementById('desc-input');
    const priorityInput = document.getElementById('priority-input');

    if (nameInput) nameInput.value = name;
    if (descInput) descInput.value = desc;
    if (priorityInput) priorityInput.value = priority;

    // Highlight the form for feedback
    const formContainer = document.querySelector('.add-main');
    if (formContainer) {
        formContainer.style.transition = '0.3s';
        formContainer.style.transform = 'scale(1.02)';
        setTimeout(() => formContainer.style.transform = 'scale(1)', 300);
        formContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    
    showToast(`Template "${name}" applied!`);
}

function deletePreset(idx) {
    presets.splice(idx, 1);
    save();
    renderPresets();
}

// --- CORE ACTIONS ---
function completeTask(id, event) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return;
    const task = tasks[taskIndex];

    const today = new Date().toISOString().split('T')[0];
    const alreadyDone = tasks.find(t => t.completed && t.text.toLowerCase() === task.text.toLowerCase() && t.completedDate.startsWith(today));
    
    if (alreadyDone) return showToast("You have already completed this quest for today!");

    const card = event.target.closest('.task-card') || event.target.closest('.countdown-card');
    const rect = event.target.getBoundingClientRect();
    createConfetti(rect.left + rect.width/2, rect.top + rect.height/2);
    card.classList.add('task-exit');
    
    setTimeout(() => {
        const statKey = Object.keys(stats).find(k => k.toLowerCase() === task.text.toLowerCase()) || task.text;
        stats[statKey] = (stats[statKey] || 0) + 1;
        if (task.recurrence && task.recurrence.type !== 'none') spawnRecurring(task);
        task.completed = true;
        task.completedDate = new Date().toISOString();
        save();
        if (document.getElementById('task-list')) renderHome();
        if (document.getElementById('completed-container')) renderCompleted();
    }, 500);
}

function spawnRecurring(oldTask) {
    const nextDate = new Date(oldTask.dueDate);
    if (oldTask.recurrence.type === 'daily') nextDate.setDate(nextDate.getDate() + 1);
    else if (oldTask.recurrence.type === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1);
    else if (oldTask.recurrence.type === 'weekly') {
        const currentDay = nextDate.getDay();
        const days = oldTask.recurrence.days.sort((a,b) => a-b);
        let found = false;
        for (let d of days) { if (d > currentDay) { nextDate.setDate(nextDate.getDate() + (d - currentDay)); found = true; break; } }
        if (!found) nextDate.setDate(nextDate.getDate() + (7 - currentDay + days[0]));
    }
    tasks.push({ ...oldTask, id: Date.now(), completed: false, completedDate: null, dueDate: nextDate.toISOString() });
}

// --- RENDER HOME ---
function renderHome() {
    const container = document.getElementById('task-list');
    const countdownContainer = document.getElementById('countdown-container');
    const sortType = document.getElementById('sort-select').value;
    const filterText = document.getElementById('filter-search').value.toLowerCase();
    if (!container) return;

    container.innerHTML = ''; countdownContainer.innerHTML = '';
    const activeTasks = tasks.filter(t => !t.completed).filter(t => t.text.toLowerCase().includes(filterText));
    
    activeTasks.sort((a, b) => {
        if (sortType === 'priority-desc') return b.priority - a.priority;
        if (sortType === 'date-asc') return new Date(a.dueDate) - new Date(b.dueDate);
        return 0;
    });

    activeTasks.forEach(task => {
        const due = new Date(task.dueDate);
        const timeLeft = getTimeRemaining(due);
        const isUrgent = timeLeft.total < (24 * 60 * 60 * 1000) && timeLeft.total > 0;
        const prioColor = ['#00e676', '#ffea00', '#ff9100', '#ff0266'][task.priority - 1];
        
        const html = `
            <div>
                <h3 style="margin:0;">${task.text}</h3>
                <small style="color:var(--text-muted)">${task.desc || ''}</small><br>
                <small style="color:var(--text-muted)">Due: ${due.toLocaleString()} ${task.recurrence.type !== 'none' ? '↻' : ''}</small>
            </div>
            <button onclick="completeTask(${task.id}, event)" style="background:${prioColor}; border:none; padding:8px 15px; border-radius:20px; color:#fff; font-weight:bold; cursor:pointer;">DONE</button>
        `;

        if (isUrgent) {
            const timerCard = document.createElement('div');
            timerCard.className = 'countdown-card';
            timerCard.innerHTML = `<h3>${task.text}</h3><div class="timer-display" id="timer-${task.id}">...</div><button onclick="completeTask(${task.id}, event)" style="background:var(--accent); border:none; padding:8px 15px; border-radius:20px; color:#fff; cursor:pointer;">COMPLETE</button>`;
            countdownContainer.appendChild(timerCard);
        } else {
            const card = document.createElement('div');
            card.className = 'task-card';
            card.style.borderLeftColor = prioColor;
            card.innerHTML = html;
            container.appendChild(card);
        }
    });
}

// --- RENDER COMPLETED ---
function renderCompleted() {
    const logContainer = document.getElementById('completed-container');
    const achContainer = document.getElementById('achievement-grid');
    if (!logContainer) return;

    // 1. QUEST LOG (Grouped by Date)
    logContainer.innerHTML = '';
    const completed = tasks.filter(t => t.completed).sort((a,b) => new Date(b.completedDate) - new Date(a.completedDate));
    
    const groups = {};
    completed.forEach(task => {
        const dateStr = new Date(task.completedDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        if (!groups[dateStr]) groups[dateStr] = [];
        groups[dateStr].push(task);
    });

    for (const date in groups) {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'date-group';
        groupDiv.innerHTML = `<div class="date-group-header">${date}</div>`;
        const listDiv = document.createElement('div');
        listDiv.className = 'date-group-tasks';
        groups[date].forEach(task => {
            const item = document.createElement('div');
            item.className = 'task-card';
            item.style.borderLeft = 'none';
            item.innerHTML = `<div><strong>${task.text}</strong>${task.desc ? `<br><small style="color:var(--text-muted)">${task.desc}</small>` : ''}</div><span style="color:var(--secondary)">✦ Done</span>`;
            listDiv.appendChild(item);
        });
        groupDiv.appendChild(listDiv);
        logContainer.appendChild(groupDiv);
    }

    // 2. ACHIEVEMENTS (Shield & Weapon System)
    achContainer.innerHTML = '';
    Object.keys(stats).forEach(taskName => {
        const count = stats[taskName];
        let currentTierIndex = -1;
        for (let i = 0; i < TIERS.length; i++) { if (count >= TIERS[i].threshold) currentTierIndex = i; else break; }
        const card = document.createElement('div');
        card.className = `achievement-card ${currentTierIndex >= 0 ? 'unlocked' : ''}`;
        const displayTier = currentTierIndex >= 0 ? TIERS[currentTierIndex] : TIERS[0];
        let html = `<h3>${taskName}</h3><div class="shield-container"><div class="shield-base" style="opacity: ${currentTierIndex >= 0 ? 1 : 0.2}">${displayTier.shield}</div><div class="weapon-overlay" style="opacity: ${currentTierIndex >= 0 ? 1 : 0.2}">${displayTier.weapon}</div></div><div style="font-weight: bold; color: var(--primary); margin-bottom: 10px;">${currentTierIndex >= 0 ? displayTier.name : '???'}</div><small>${count} Quests Completed</small>`;
        if (currentTierIndex < TIERS.length - 1) {
            const nextTier = TIERS[currentTierIndex + 1];
            const prev = currentTierIndex >= 0 ? TIERS[currentTierIndex].threshold : 0;
            const percent = Math.min(100, ((count - prev) / (nextTier.threshold - prev)) * 100);
            html += `<div style="margin-top:15px;"><small>Next: ${nextTier.name} (${nextTier.threshold})</small><div class="progress-bar"><div class="progress-fill" style="width:${percent}%; background: var(--secondary);"></div></div></div>`;
        } else html += `<div style="margin-top:15px; color: var(--tier-goat); font-weight:bold;">MAX RANK ATTAINED</div>`;
        card.innerHTML = html;
        achContainer.appendChild(card);
    });
}

setInterval(() => {
    document.querySelectorAll('[id^="timer-"]').forEach(t => {
        const id = parseInt(t.id.split('-')[1]);
        const task = tasks.find(x => x.id === id);
        if (task) {
            const time = getTimeRemaining(task.dueDate);
            t.innerHTML = time.total <= 0 ? "OVERDUE!" : `${time.hours}h ${time.minutes}m ${time.seconds}s`;
        }
    });
}, 1000);

initTheme();
if (document.getElementById('task-list')) {
    renderHome();
    document.getElementById('sort-select').addEventListener('change', renderHome);
    document.getElementById('filter-search').addEventListener('input', renderHome);
}
if (document.getElementById('completed-container')) renderCompleted();