// ===== Elements =====
const form = document.getElementById('expense-form');
const summary = document.getElementById('summary');
const tbody = document.getElementById('expense-tbody');
const filterSelect = document.getElementById('filter-category');
const currencySelect = document.getElementById('currency');
const exportBtn = document.getElementById('export-btn');
const importInput = document.getElementById('import-input');

// ===== Load from LocalStorage =====
let expenses = JSON.parse(localStorage.getItem('expenses')) || [];
const today = () => new Date().toISOString().slice(0, 10);
expenses.forEach(e => { if (!e.date) e.date = today(); });
localStorage.setItem('expenses', JSON.stringify(expenses));
const savedCurrency = localStorage.getItem('currency') || 'INR';
if (currencySelect) currencySelect.value = savedCurrency;

// ===== Helpers =====
function save() {
  localStorage.setItem('expenses', JSON.stringify(expenses));
}

function formatMoney(amount) {
  const currency = currencySelect ? currencySelect.value : 'INR';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  return (amount || 0).toLocaleString(locale, {
    style: 'currency',
    currency: currency
  });
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
}

// ===== Form Submit =====
form.addEventListener('submit', e => {
  e.preventDefault();

  const name = document.getElementById('expense-name').value.trim();
  const amount = parseFloat(document.getElementById('expense-amount').value);
  const category =
    document.getElementById('expense-category').value.trim().toLowerCase() || 'others';
  const date =
    document.getElementById('expense-date').value ||
    new Date().toISOString().slice(0, 10);

  if (!name) return alert('Please enter expense name');
  if (isNaN(amount) || amount <= 0)
    return alert('Please enter valid amount');

  expenses.push({
    id: crypto.randomUUID(),
    name,
    amount,
    category,
    date
  });
  apiAddExpense(name, amount, category);

  save();
  form.reset();
  updateAll();
});

// ===== Display Expenses =====
function displayExpenses() {
  tbody.innerHTML = '';
  const filter = filterSelect.value;

  const filtered =
    filter === 'all'
      ? expenses
      : expenses.filter(e => e.category === filter);

  filtered.forEach(e => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${e.name}</td>
      <td>${capitalize(e.category)}</td>
      <td>${formatMoney(e.amount)}</td>
      <td>${e.date || today()}</td>
      <td>
        <button class="btn btn-edit" data-id="${e.id}">Edit</button>
        <button class="btn btn-delete" data-id="${e.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ===== Edit / Delete =====
tbody.addEventListener('click', e => {
  const id = e.target.dataset.id;
  if (!id) return;

  if (e.target.classList.contains('btn-delete')) {
    expenses = expenses.filter(x => x.id !== id);
  }

  if (e.target.classList.contains('btn-edit')) {
    const exp = expenses.find(x => x.id === id);
    if (!exp) return;

    document.getElementById('expense-name').value = exp.name;
    document.getElementById('expense-amount').value = exp.amount;
    document.getElementById('expense-category').value = exp.category;
    document.getElementById('expense-date').value = exp.date || today();

    expenses = expenses.filter(x => x.id !== id);
  }

  save();
  updateAll();
});

// ===== Filter =====
filterSelect.addEventListener('change', updateAll);

// ===== Currency Change =====
currencySelect.addEventListener('change', () => {
  localStorage.setItem('currency', currencySelect.value);
  displayExpenses();
  calculateSummary();
});

// ===== Summary =====
function calculateSummary() {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  summary.textContent = `Total Expense: ${formatMoney(total)}`;
}

// ===== Chart =====
let expenseChart;
function updateChart() {
  const totals = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});

  if (expenseChart) expenseChart.destroy();

  expenseChart = new Chart(document.getElementById('expense-chart'), {
    type: 'pie',
    data: {
      labels: Object.keys(totals).map(capitalize),
      datasets: [{
        data: Object.values(totals)
      }]
    }
  });
}

// ===== CSV Export =====
exportBtn.addEventListener('click', () => {
  if (!expenses.length) return alert('No data to export');

  const rows = [
    ['Name', 'Category', 'Amount', 'Date'],
    ...expenses.map(e => [e.name, e.category, e.amount, e.date])
  ];

  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });

  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'expenses.csv';
  a.click();
});

// ===== CSV Import =====
importInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const lines = reader.result.trim().split('\n').slice(1);
    lines.forEach(line => {
      const [name, category, amount, date] = line.split(',');
      expenses.push({
        id: crypto.randomUUID(),
        name,
        category: category || 'others',
        amount: Number(amount) || 0,
        date: date || new Date().toISOString().slice(0, 10)
      });
    });
    save();
    updateAll();
  };
  reader.readAsText(file);
});

// ===== Categories =====
function updateCategoryList() {
  const datalist = document.getElementById('categories');
  datalist.innerHTML = '';

  const unique = [...new Set(expenses.map(e => e.category))];
  unique.forEach(cat => {
    const option = document.createElement('option');
    option.value = cat;
    datalist.appendChild(option);
  });

  filterSelect.innerHTML =
    `<option value="all">All</option>` +
    unique.map(c => `<option value="${c}">${capitalize(c)}</option>`).join('');
}

// ===== Update All =====
function updateAll() {
  displayExpenses();
  calculateSummary();
  updateChart();
  updateCategoryList();
}

// ===== Init =====
updateAll();
