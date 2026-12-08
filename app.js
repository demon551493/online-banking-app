(() => {
  'use strict';

  const STORAGE_KEY = 'daylight-tasks-v1';
  const form = document.querySelector('#add-form');
  const taskInput = document.querySelector('#task-input');
  const dueDateInput = document.querySelector('#due-date');
  const priorityInput = document.querySelector('#priority');
  const taskList = document.querySelector('#task-list');
  const emptyState = document.querySelector('#empty-state');
  const searchInput = document.querySelector('#search-input');
  const dialog = document.querySelector('#edit-dialog');
  const editForm = document.querySelector('#edit-form');
  const toast = document.querySelector('#toast');
  let tasks = loadTasks();
  let currentFilter = 'all';
  let editingId = null;
  let toastTimer;

  const today = new Date();
  document.querySelector('#today-label').textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
  }).format(today);

  function loadTasks() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(stored) ? stored.filter((task) => task && typeof task.id === 'string' && typeof task.title === 'string') : [];
    } catch (error) {
      console.warn('Could not read the saved task list.', error);
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      return true;
    } catch (error) {
      console.warn('Could not save the task list.', error);
      showToast('Could not save changes. Check your browser storage settings.');
      return false;
    }
  }

  function createId() {
    return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function formatDueDate(value) {
    if (!value) return '';
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
  }

  function render() {
    const search = searchInput.value.trim().toLocaleLowerCase();
    const filtered = tasks.filter((task) => {
      const matchesFilter = currentFilter === 'all' || (currentFilter === 'active' ? !task.completed : task.completed);
      return matchesFilter && task.title.toLocaleLowerCase().includes(search);
    });
    taskList.replaceChildren(...filtered.map(createTaskCard));
    emptyState.hidden = filtered.length !== 0;
    if (filtered.length === 0) {
      const noTasks = tasks.length === 0;
      document.querySelector('#empty-title').textContent = search ? 'No matches just yet.' : noTasks ? 'A fresh start.' : 'All caught up.';
      document.querySelector('#empty-copy').textContent = search
        ? 'Try another search, or add a new task above.'
        : noTasks ? 'Add your first task above and take it one step at a time.' : 'Nothing in this view. Enjoy the breathing room.';
    }
    const activeCount = tasks.filter((task) => !task.completed).length;
    const completedCount = tasks.length - activeCount;
    document.querySelector('#all-count').textContent = tasks.length;
    document.querySelector('#active-count').textContent = activeCount;
    document.querySelector('#completed-count').textContent = completedCount;
    document.querySelector('#heading-count').textContent = tasks.length;
    document.querySelector('#clear-completed').hidden = completedCount === 0;
  }

  function createTaskCard(task) {
    const card = document.createElement('article');
    card.className = `task-card${task.completed ? ' completed' : ''}`;
    const check = document.createElement('button');
    check.className = 'check-button';
    check.type = 'button';
    check.setAttribute('aria-label', task.completed ? `Mark ${task.title} as not done` : `Complete ${task.title}`);
    check.setAttribute('aria-pressed', String(Boolean(task.completed)));
    check.textContent = task.completed ? '✓' : '';
    check.addEventListener('click', () => toggleTask(task.id));

    const main = document.createElement('div');
    main.className = 'task-main';
    const title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = task.title;
    main.append(title);

    const meta = document.createElement('div');
    meta.className = 'task-meta';
    const priority = document.createElement('span');
    priority.className = `priority ${task.priority || 'normal'}`;
    priority.textContent = task.priority === 'high' ? 'Important' : task.priority === 'low' ? 'Whenever' : 'Normal';
    meta.append(priority);
    if (task.dueDate) {
      const due = document.createElement('span');
      due.className = 'task-due';
      due.textContent = `Due ${formatDueDate(task.dueDate)}`;
      if (!task.completed && task.dueDate < new Date().toISOString().slice(0, 10)) due.classList.add('overdue');
      meta.append(due);
    }
    main.append(meta);

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    const edit = document.createElement('button');
    edit.className = 'icon-button';
    edit.type = 'button';
    edit.setAttribute('aria-label', `Edit ${task.title}`);
    edit.textContent = '✎';
    edit.addEventListener('click', () => openEditDialog(task));
    const remove = document.createElement('button');
    remove.className = 'icon-button delete';
    remove.type = 'button';
    remove.setAttribute('aria-label', `Delete ${task.title}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => deleteTask(task.id));
    actions.append(edit, remove);
    card.append(check, main, actions);
    return card;
  }

  function toggleTask(id) {
    tasks = tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task);
    saveTasks();
    render();
  }

  function deleteTask(id) {
    tasks = tasks.filter((task) => task.id !== id);
    saveTasks();
    render();
    showToast('Task removed.');
  }

  function openEditDialog(task) {
    editingId = task.id;
    editForm.elements.title.value = task.title;
    editForm.elements.dueDate.value = task.dueDate || '';
    editForm.elements.priority.value = task.priority || 'normal';
    dialog.showModal();
    editForm.elements.title.focus();
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = taskInput.value.trim();
    if (!title) return taskInput.focus();
    tasks.unshift({
      id: createId(), title, completed: false,
      dueDate: dueDateInput.value,
      priority: priorityInput.value,
      createdAt: new Date().toISOString()
    });
    saveTasks();
    form.reset();
    taskInput.focus();
    render();
  });

  editForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = editForm.elements.title.value.trim();
    if (!title || !editingId) return;
    tasks = tasks.map((task) => task.id === editingId ? {
      ...task, title, dueDate: editForm.elements.dueDate.value, priority: editForm.elements.priority.value
    } : task);
    saveTasks();
    dialog.close();
    render();
    showToast('Changes saved.');
    editingId = null;
  });

  function closeDialog() { dialog.close(); editingId = null; }
  document.querySelector('#close-dialog').addEventListener('click', closeDialog);
  document.querySelector('#cancel-edit').addEventListener('click', closeDialog);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) closeDialog(); });
  searchInput.addEventListener('input', render);

  function setFilter(filter) {
    currentFilter = filter;
    document.querySelectorAll('[data-filter]').forEach((button) => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('active', active);
      if (button.classList.contains('tab')) button.setAttribute('aria-pressed', String(active));
      if (button.classList.contains('nav-item')) {
        if (active) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
      }
    });
    render();
  }
  document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.filter)));

  document.querySelector('#clear-completed').addEventListener('click', () => {
    tasks = tasks.filter((task) => !task.completed);
    saveTasks();
    render();
    showToast('Completed tasks cleared.');
  });

  render();
})();
