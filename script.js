const taskList = document.getElementById('task-list');
const taskInput = document.getElementById('task-input');
const addBtn = document.getElementById('add-btn');
const searchInput = document.getElementById('search-input');
const loader = document.getElementById('loader');
const activeCountSpan = document.getElementById('active-count');
const userInfoDiv = document.getElementById('user-info');

let allTasks = [];
let currentFilter = 'all';

let searchQuery = ''; 

function showLoader() {
    loader.classList.remove('hidden');
}

function hideLoader() {
    loader.classList.add('hidden');
}

function showError(message) {
    alert(message);
}

function createTaskElement(task) {
    const li = document.createElement('li');
    li.classList.add('task-item');
    li.dataset.id = task.id;

    if (task.completed) {
        li.classList.add('completed');
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.classList.add('task-checkbox');

    const span = document.createElement('span');
    span.textContent = task.title;
    span.classList.add('task-title');

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Видалити';
    deleteBtn.classList.add('task-delete');

    li.append(checkbox, span, deleteBtn);
    return li;
}

function renderTasks(items) {
    taskList.innerHTML = '';
    let filtered = items;

    if (currentFilter === 'active') {
        filtered = filtered.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filtered = filtered.filter(t => t.completed);
    }

    if (searchQuery.trim() !== '') {
        filtered = filtered.filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    filtered.forEach(task => {
        const taskElement = createTaskElement(task);
        taskList.appendChild(taskElement);
    });

    let activeCount = 0;
    for(let i = 0; i < allTasks.length; i++) {
        if(!allTasks[i].completed) {
            activeCount++;
        }
    }
    activeCountSpan.textContent = activeCount;
}

async function loadTasks() {
    showLoader();
    try {
        const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=20');
        
        if (!response.ok) throw new Error('Помилка сервера'); 
        
        const tasks = await response.json();
        
        allTasks = tasks.map(task => ({
            id: task.id,
            title: task.title,
            completed: task.completed
        }));
        renderTasks(allTasks);
    } catch (error) {
        showError('Упс, не вийшло завантажити завдання. Спробуйте оновити сторінку.');
        console.error(error);
    } finally {
        hideLoader();
    }
}

async function addTask(title) {
    if (!title.trim()) return;
    showLoader();
    try {
        const response = await fetch('https://jsonplaceholder.typicode.com/todos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: title,
                completed: false,
                userId: 1
            })
        });
        
        if (!response.ok) throw new Error('Помилка HTTP');
        const newTask = await response.json();
        
        allTasks.unshift({
            id: newTask.id,
            title: newTask.title,
            completed: false
        });
        
        renderTasks(allTasks);
        taskInput.value = '';
        addBtn.disabled = true;
    } catch (error) {
        showError('Помилка при додаванні. Спробуйте ще раз.');
        console.error(error);
    } finally {
        hideLoader();
    }
}

async function deleteTask(id) {
    showLoader();
    try {
        const response = await fetch(`https://jsonplaceholder.typicode.com/todos/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Щось пішло не так');
        
        allTasks = allTasks.filter(task => task.id !== id);
        renderTasks(allTasks);
    } catch (error) {
        showError('Не змогли видалити таску');
        console.error(error);
    } finally {
        hideLoader();
    }
}

async function toggleTask(id, completed) {
    showLoader();
    try {
        const response = await fetch(`https://jsonplaceholder.typicode.com/todos/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: completed })
        });
        if (!response.ok) throw new Error('Помилка HTTP');
        
        for (let i = 0; i < allTasks.length; i++) {
            if (allTasks[i].id === id) {
                allTasks[i].completed = completed;
                break;
            }
        }
        renderTasks(allTasks);
    } catch (error) {
        showError('Не вдалося оновити статус');
        console.error(error);
    } finally {
        hideLoader();
    }
}

async function loadInitialData() {
    showLoader();
    try {
        const [todosResponse, userResponse] = await Promise.all([
            fetch('https://jsonplaceholder.typicode.com/todos?_limit=20'),
            fetch('https://jsonplaceholder.typicode.com/users/1')
        ]);
        
        if (!todosResponse.ok || !userResponse.ok) throw new Error('Помилка завантаження');
        
        const todos = await todosResponse.json();
        const user = await userResponse.json();

        allTasks = todos.map(t => ({ id: t.id, title: t.title, completed: t.completed }));
        renderTasks(allTasks);
        
        userInfoDiv.innerHTML = `Користувач: ${user.name} (${user.email})`;
    } catch (error) {
        showError('Не вдалося завантажити дані. Спробуйте пізніше.');
        console.error(error);
    } finally {
        hideLoader();
    }
}

function debounce(func, delay) {
    let timeoutId;
    return function(...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
}

document.addEventListener('DOMContentLoaded', () => {
    loadInitialData();

    taskList.addEventListener('click', (event) => {
        const target = event.target;
        const taskItem = target.closest('.task-item');
        
        if (!taskItem) return;
        
        const taskId = Number(taskItem.dataset.id);
        
        if (target.classList.contains('task-delete')) {
            deleteTask(taskId);
        } else if (target.classList.contains('task-checkbox')) {
            toggleTask(taskId, target.checked);
        }
    });

    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks(allTasks);
        });
    });

    taskInput.addEventListener('input', () => {
        if (taskInput.value.trim() === '') {
            addBtn.disabled = true;
        } else {
            addBtn.disabled = false;
        }
    });

    addBtn.addEventListener('click', () => {
        addTask(taskInput.value);
    });

    taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !addBtn.disabled) {
            addTask(taskInput.value);
        } else if (e.key === 'Escape') {
            taskInput.value = '';
            addBtn.disabled = true;
        }
    });

    const debouncedSearch = debounce((event) => {
        searchQuery = event.target.value;
        renderTasks(allTasks);
    }, 300);
    
    searchInput.addEventListener('input', debouncedSearch);
});