(() => {
  'use strict';

  const STORAGE_KEY = 'northstar-demo-bank-v1';
  const accountsSeed = [
    { id: 'checking', name: 'Everyday Checking', last4: '4821', kind: 'Checking', icon: '▤', balance: 428650 },
    { id: 'savings', name: 'Growth Savings', last4: '9034', kind: 'Savings', icon: '◒', balance: 1275400 },
    { id: 'travel', name: 'Travel Fund', last4: '1762', kind: 'Savings', icon: '✈', balance: 83520 }
  ];
  const transactionsSeed = [
    { id: 'seed-1', title: 'Monthly salary', detail: 'Acme Studio', date: daysAgo(0), account: 'checking', amount: 325000, type: 'income', status: 'Completed' },
    { id: 'seed-2', title: 'Grocery Market', detail: 'Shopping', date: daysAgo(1), account: 'checking', amount: -8642, type: 'spending', status: 'Completed' },
    { id: 'seed-3', title: 'Transfer to savings', detail: 'Between accounts', date: daysAgo(2), account: 'savings', amount: 50000, type: 'transfer', status: 'Completed' },
    { id: 'seed-4', title: 'Electricity bill', detail: 'Utilities', date: daysAgo(3), account: 'checking', amount: -7290, type: 'spending', status: 'Completed' },
    { id: 'seed-5', title: 'Coffee House', detail: 'Food & drink', date: daysAgo(4), account: 'checking', amount: -625, type: 'spending', status: 'Completed' },
    { id: 'seed-6', title: 'Interest earned', detail: 'Monthly interest', date: daysAgo(5), account: 'savings', amount: 847, type: 'income', status: 'Completed' },
    { id: 'seed-7', title: 'Online subscription', detail: 'Entertainment', date: daysAgo(6), account: 'checking', amount: -1499, type: 'spending', status: 'Completed' }
  ];

  let state = loadState();
  let visibleLimit = 5;
  let toastTimer;
  let hideBalance = false;
  const dialog = document.querySelector('#action-dialog');
  const form = document.querySelector('#action-form');
  const amountInput = document.querySelector('#action-amount');
  const searchInput = document.querySelector('#transaction-search');
  let currentAction = 'transfer';

  function daysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString();
  }

  function copySeed() {
    return { accounts: accountsSeed.map((account) => ({ ...account })), transactions: transactionsSeed.map((transaction) => ({ ...transaction })) };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && Array.isArray(saved.accounts) && Array.isArray(saved.transactions) && saved.accounts.length === accountsSeed.length) {
        return {
          accounts: saved.accounts.map((account, index) => ({ ...accountsSeed[index], ...account, balance: Number.isSafeInteger(account.balance) && account.balance >= 0 ? account.balance : accountsSeed[index].balance })),
          transactions: saved.transactions.filter((item) => item && typeof item.id === 'string' && typeof item.title === 'string' && Number.isSafeInteger(item.amount)).slice(0, 250)
        };
      }
    } catch (error) {
      console.warn('Unable to load demo banking data.', error);
    }
    return copySeed();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn('Unable to save demo banking data.', error);
      showToast('Could not save this change in browser storage.');
      return false;
    }
  }

  function formatMoney(cents, hidden = hideBalance) {
    if (hidden) return '••••••';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
  }

  function createId() {
    return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function accountById(id) { return state.accounts.find((account) => account.id === id); }

  function render() {
    const total = state.accounts.reduce((sum, account) => sum + account.balance, 0);
    document.querySelector('#total-balance').textContent = formatMoney(total);
    document.querySelector('#account-count').textContent = `${state.accounts.length} accounts`;
    document.querySelector('#account-heading-count').textContent = state.accounts.length;
    renderAccounts();
    renderTransactions();
    fillAccountOptions();
  }

  function renderAccounts() {
    const grid = document.querySelector('#account-grid');
    grid.replaceChildren(...state.accounts.map((account) => {
      const card = document.createElement('article');
      card.className = 'account-card';
      const head = document.createElement('div');
      head.className = 'account-card-head';
      const type = document.createElement('div');
      type.className = 'account-type';
      const icon = document.createElement('span');
      icon.className = 'account-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = account.icon;
      const name = document.createElement('span');
      name.textContent = account.name;
      type.append(icon, name);
      const dots = document.createElement('button');
      dots.className = 'account-dots';
      dots.type = 'button';
      dots.textContent = '···';
      dots.setAttribute('aria-label', `${account.name} account details`);
      dots.addEventListener('click', () => showToast(`${account.name} •••• ${account.last4} — ${account.kind}`));
      head.append(type, dots);
      const number = document.createElement('p');
      number.className = 'account-number';
      number.textContent = `••••  ••••  ••••  ${account.last4}`;
      const balance = document.createElement('p');
      balance.className = 'account-balance';
      balance.textContent = formatMoney(account.balance);
      const meta = document.createElement('div');
      meta.className = 'account-meta';
      const kind = document.createElement('span');
      kind.textContent = account.kind;
      const available = document.createElement('span');
      available.textContent = 'Available balance';
      meta.append(kind, available);
      card.append(head, number, balance, meta);
      return card;
    }));
  }

  function renderTransactions() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    const filtered = state.transactions.filter((transaction) => {
      const account = accountById(transaction.account);
      return [transaction.title, transaction.detail, account?.name || '', transaction.type].join(' ').toLocaleLowerCase().includes(query);
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
    const shown = filtered.slice(0, visibleLimit);
    const list = document.querySelector('#transaction-list');
    list.replaceChildren(...shown.map(createTransactionRow));
    document.querySelector('#empty-state').hidden = filtered.length !== 0;
    document.querySelector('#transaction-count').textContent = filtered.length ? `Showing ${shown.length} of ${filtered.length} transactions` : 'Showing 0 transactions';
    document.querySelector('#show-all-button').hidden = filtered.length <= visibleLimit;
  }

  function createTransactionRow(transaction) {
    const row = document.createElement('tr');
    const item = document.createElement('td');
    item.className = 'transaction-cell';
    const icon = document.createElement('span');
    icon.className = `transaction-icon ${transaction.type}`;
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = transaction.type === 'income' ? '↓' : transaction.type === 'transfer' ? '⇄' : '↗';
    const title = document.createElement('span');
    title.className = 'transaction-name';
    const titleText = document.createElement('span');
    titleText.textContent = transaction.title;
    const detail = document.createElement('small');
    detail.textContent = transaction.detail || 'Demo transaction';
    title.append(titleText, detail);
    item.append(icon, title);
    const date = document.createElement('td');
    date.textContent = formatDate(transaction.date);
    const accountCell = document.createElement('td');
    const account = accountById(transaction.account);
    accountCell.textContent = account ? `${account.kind} ••${account.last4}` : '—';
    const status = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'status-badge';
    badge.textContent = transaction.status || 'Completed';
    status.append(badge);
    const amount = document.createElement('td');
    amount.className = `amount${transaction.amount > 0 ? ' positive' : ''}`;
    amount.textContent = `${transaction.amount > 0 ? '+' : '−'}${formatMoney(Math.abs(transaction.amount), false)}`;
    row.append(item, date, accountCell, status, amount);
    return row;
  }

  function fillAccountOptions() {
    const from = document.querySelector('#from-account');
    const to = document.querySelector('#to-account');
    const selectedFrom = from.value;
    const selectedTo = to.value;
    const options = state.accounts.map((account) => {
      const option = document.createElement('option');
      option.value = account.id;
      option.textContent = `${account.name} ••${account.last4}`;
      return option;
    });
    from.replaceChildren(...options.map((option) => option.cloneNode(true)));
    to.replaceChildren(...options.map((option) => option.cloneNode(true)));
    if (state.accounts.some((account) => account.id === selectedFrom)) from.value = selectedFrom;
    if (state.accounts.some((account) => account.id === selectedTo)) to.value = selectedTo;
    if (from.value === to.value && state.accounts.length > 1) to.selectedIndex = (from.selectedIndex + 1) % state.accounts.length;
  }

  function openAction(action) {
    currentAction = action;
    const titles = { transfer: 'Transfer funds', deposit: 'Add demo funds', withdraw: 'Withdraw demo funds' };
    const descriptions = { transfer: 'Move money between your demo accounts.', deposit: 'Add simulated funds to one of your demo accounts.', withdraw: 'Withdraw simulated funds from one of your demo accounts.' };
    document.querySelector('#dialog-title').textContent = titles[action];
    document.querySelector('#dialog-description').textContent = descriptions[action];
    document.querySelector('#to-account-wrap').hidden = action !== 'transfer';
    document.querySelector('#dialog-eyebrow').textContent = action === 'transfer' ? 'DEMO TRANSFER' : 'DEMO ACCOUNT ACTION';
    document.querySelector('#submit-action').textContent = action === 'transfer' ? 'Review transfer' : action === 'deposit' ? 'Add demo funds' : 'Withdraw demo funds';
    document.querySelector('#form-error').textContent = '';
    form.reset();
    fillAccountOptions();
    dialog.showModal();
    amountInput.focus();
  }

  function showToast(message) {
    const toast = document.querySelector('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }

  function submitTransaction(event) {
    event.preventDefault();
    const error = document.querySelector('#form-error');
    error.textContent = '';
    const amount = Math.round(Number(amountInput.value) * 100);
    const from = accountById(document.querySelector('#from-account').value);
    const to = accountById(document.querySelector('#to-account').value);
    const note = document.querySelector('#action-note').value.trim();
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 100000000) {
      error.textContent = 'Enter an amount between $0.01 and $1,000,000.00.';
      amountInput.focus();
      return;
    }
    if (!from) {
      error.textContent = 'Choose a valid account.';
      return;
    }
    if (currentAction !== 'deposit' && from.balance < amount) {
      error.textContent = 'That amount is greater than the available demo balance.';
      amountInput.focus();
      return;
    }
    if (currentAction === 'transfer' && (!to || from.id === to.id)) {
      error.textContent = 'Choose two different accounts for your transfer.';
      return;
    }
    if (currentAction === 'transfer' && to.balance + amount > Number.MAX_SAFE_INTEGER) {
      error.textContent = 'The destination balance is too large for this demo.';
      return;
    }

    const date = new Date().toISOString();
    const prefix = currentAction === 'deposit' ? 'Demo deposit' : currentAction === 'withdraw' ? 'Demo withdrawal' : 'Transfer';
    if (currentAction === 'deposit') {
      from.balance += amount;
      state.transactions.unshift({ id: createId(), title: note || prefix, detail: 'Demo funds added', date, account: from.id, amount, type: 'income', status: 'Completed' });
    } else if (currentAction === 'withdraw') {
      from.balance -= amount;
      state.transactions.unshift({ id: createId(), title: note || prefix, detail: 'Demo withdrawal', date, account: from.id, amount: -amount, type: 'spending', status: 'Completed' });
    } else {
      from.balance -= amount;
      to.balance += amount;
      const transferName = note || `Transfer to ${to.name}`;
      state.transactions.unshift({ id: createId(), title: transferName, detail: `Transfer to ${to.name}`, date, account: from.id, amount: -amount, type: 'transfer', status: 'Completed' });
      state.transactions.unshift({ id: createId(), title: transferName, detail: `Transfer from ${from.name}`, date, account: to.id, amount, type: 'transfer', status: 'Completed' });
    }
    state.transactions = state.transactions.slice(0, 250);
    saveState();
    visibleLimit = 5;
    render();
    dialog.close();
    showToast(currentAction === 'transfer' ? 'Demo transfer completed.' : currentAction === 'deposit' ? 'Demo funds added.' : 'Demo withdrawal completed.');
  }

  function exportTransactions() {
    const headers = ['Date', 'Transaction', 'Details', 'Account', 'Amount USD', 'Status'];
    const rows = state.transactions.map((transaction) => {
      const account = accountById(transaction.account);
      return [new Date(transaction.date).toISOString(), transaction.title, transaction.detail || '', account ? `${account.name} ••${account.last4}` : '', (transaction.amount / 100).toFixed(2), transaction.status || 'Completed'];
    });
    const csv = [headers, ...rows].map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'northstar-demo-transactions.csv';
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Demo activity exported as CSV.');
  }

  document.querySelector('#today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date());
  document.querySelectorAll('[data-action]').forEach((button) => button.addEventListener('click', () => {
    const action = button.dataset.action;
    if (action === 'accounts') {
      document.querySelector('#accounts').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    openAction(action);
  }));
  form.addEventListener('submit', submitTransaction);
  searchInput.addEventListener('input', () => { visibleLimit = 5; renderTransactions(); });
  document.querySelector('#show-all-button').addEventListener('click', () => { visibleLimit = state.transactions.length; renderTransactions(); });
  document.querySelector('#export-button').addEventListener('click', exportTransactions);
  document.querySelector('#toggle-balance').addEventListener('click', (event) => {
    hideBalance = !hideBalance;
    event.currentTarget.setAttribute('aria-pressed', String(hideBalance));
    event.currentTarget.setAttribute('aria-label', hideBalance ? 'Show balance' : 'Hide balance');
    render();
  });
  document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
  document.querySelector('#cancel-action').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  document.querySelector('#reset-demo').addEventListener('click', () => {
    if (!window.confirm('Reset all demo accounts and transactions to their original sample data?')) return;
    state = copySeed();
    saveState();
    visibleLimit = 5;
    searchInput.value = '';
    render();
    showToast('Demo data has been reset.');
  });
  document.querySelector('#profile-menu').addEventListener('click', () => showToast('This demo profile has no settings or sign-in.'));
  document.querySelector('.top-avatar').addEventListener('click', () => showToast('This demo profile has no settings or sign-in.'));
  document.querySelector('.notification-button').addEventListener('click', () => showToast('You’re all caught up in this demo.'));

  render();
})();
