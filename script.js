const form = document.getElementById('paymentForm');
const formScreen = document.getElementById('formScreen');
const previewScreen = document.getElementById('previewScreen');
const backBtn = document.getElementById('backBtn');
const downloadBtn = document.getElementById('downloadBtn');

const previewFields = {
  address: document.getElementById('previewAddress'),
  signatureDate: document.getElementById('previewSignatureDate'),
  total: document.getElementById('previewTotal'),
  recipient: document.getElementById('previewRecipient'),
  email: document.getElementById('previewEmail')
};

const previewItemsBody = document.getElementById('previewItemsBody');

const addItemBtn = document.getElementById('addItemBtn');
const itemsList = document.getElementById('itemsList');
const itemsTotal = document.getElementById('itemsTotal');

function getTodayIsoDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

form.signatureDate.value = getTodayIsoDate();

function createItemRow(item = {}) {
  const row = document.createElement('div');
  row.className = 'item-row';
  row.innerHTML = `
    <input class="item-name" type="text" placeholder="תיאור פריט" value="${item.name || ''}" />
    <input class="item-qty" type="number" step="1" min="0" placeholder="כמות" value="${item.qty || ''}" />
    <input class="item-unit-price" type="number" step="0.01" min="0" placeholder="מחיר יחידה" value="${item.unitPrice || ''}" />
    <input class="item-line-total" type="text" placeholder="סה"כ לפריט" value="0.00 ₪" readonly />
    <button type="button" class="remove-item-btn">×</button>
  `;

  row.querySelector('.item-qty').addEventListener('input', updateItemsTotal);
  row.querySelector('.item-unit-price').addEventListener('input', updateItemsTotal);
  row.querySelector('.item-name').addEventListener('input', () => {
    row.querySelector('.item-name').classList.remove('invalid');
  });
  row.querySelector('.remove-item-btn').addEventListener('click', () => {
    if (itemsList.children.length > 1) {
      row.remove();
      updateItemsTotal();
    }
  });

  return row;
}

function ensureInitialItemRow() {
  if (!itemsList.children.length) {
    itemsList.appendChild(createItemRow());
  }
}

function getItemRows() {
  return Array.from(itemsList.querySelectorAll('.item-row'));
}

function updateItemsTotal() {
  const total = getItemRows().reduce((sum, row) => {
    const qty = Number(row.querySelector('.item-qty').value);
    const unitPrice = Number(row.querySelector('.item-unit-price').value);
    const lineTotal = (Number.isFinite(qty) ? qty : 0) * (Number.isFinite(unitPrice) ? unitPrice : 0);
    row.querySelector('.item-line-total').value = formatCurrency(lineTotal);
    return sum + lineTotal;
  }, 0);

  itemsTotal.textContent = formatCurrency(total);
  return total;
}

function getItemData() {
  return getItemRows().map((row) => ({
    name: row.querySelector('.item-name').value.trim(),
    qty: Number(row.querySelector('.item-qty').value) || 0,
    unitPrice: Number(row.querySelector('.item-unit-price').value) || 0
  }));
}

function validateItems() {
  let isValid = true;
  getItemRows().forEach((row) => {
    const nameInput = row.querySelector('.item-name');
    const qtyInput = row.querySelector('.item-qty');
    const unitPriceInput = row.querySelector('.item-unit-price');
    const nameOk = nameInput.value.trim() !== '';
    const qtyValue = qtyInput.value.trim();
    const unitPriceValue = unitPriceInput.value.trim();
    const qtyOk = qtyValue !== '' && !Number.isNaN(Number(qtyValue)) && Number(qtyValue) >= 0;
    const unitPriceOk = unitPriceValue !== '' && !Number.isNaN(Number(unitPriceValue)) && Number(unitPriceValue) >= 0;

    nameInput.classList.toggle('invalid', !nameOk);
    qtyInput.classList.toggle('invalid', !qtyOk);
    unitPriceInput.classList.toggle('invalid', !unitPriceOk);

    if (!nameOk || !qtyOk || !unitPriceOk) {
      isValid = false;
    }
  });
  return isValid;
}

function renderItemsPreview(items) {
  previewItemsBody.innerHTML = '';
  if (!items.length) return;

  items.forEach((item) => {
    const row = document.createElement('tr');
    const nameCell = document.createElement('td');
    const qtyCell = document.createElement('td');
    const unitPriceCell = document.createElement('td');
    const lineTotalCell = document.createElement('td');

    nameCell.textContent = item.name;
    qtyCell.textContent = String(item.qty);
    unitPriceCell.textContent = formatCurrency(item.unitPrice);
    lineTotalCell.textContent = formatCurrency(item.qty * item.unitPrice);

    row.appendChild(nameCell);
    row.appendChild(qtyCell);
    row.appendChild(unitPriceCell);
    row.appendChild(lineTotalCell);
    previewItemsBody.appendChild(row);
  });
}

addItemBtn.addEventListener('click', () => {
  itemsList.appendChild(createItemRow());
  updateItemsTotal();
});

ensureInitialItemRow();
updateItemsTotal();

function showScreen(screenToShow) {
  formScreen.classList.remove('active');
  previewScreen.classList.remove('active');
  screenToShow.classList.add('active');
}

function formatCurrency(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return '';
  }
  return `${number.toLocaleString('he-IL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₪`;
}

function formatDate(value) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString('he-IL');
}

function sanitizeFileName(value) {
  const cleaned = (value || 'טופס')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'טופס';
}

function validateForm() {
  const inputs = Array.from(form.querySelectorAll('input'));
  let isValid = true;

  inputs.forEach((input) => {
    const hasValue = input.value.trim() !== '';
    input.classList.toggle('invalid', !hasValue);
    if (!hasValue) {
      isValid = false;
    }
  });

  if (!validateItems()) {
    isValid = false;
  }

  return isValid;
}

function fillPreviewFromForm() {
  const values = {
    address: form.address.value.trim(),
    signatureDate: formatDate(form.signatureDate.value),
    recipient: form.recipient.value.trim(),
    email: form.email.value.trim(),
    items: getItemData()
  };

  previewFields.address.textContent = values.address;
  previewFields.signatureDate.textContent = values.signatureDate;
  renderItemsPreview(values.items);
  previewFields.total.textContent = formatCurrency(values.items.reduce((sum, item) => sum + (item.qty * item.unitPrice), 0));
  previewFields.recipient.textContent = values.recipient;
  previewFields.email.textContent = values.email;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const isValid = validateForm();
  fillPreviewFromForm();
  showScreen(previewScreen);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (!isValid) {
    form.querySelectorAll('input, textarea').forEach((input) => {
      if (!input.value.trim()) {
        input.classList.add('invalid');
      }
    });
  }
});

backBtn.addEventListener('click', () => {
  showScreen(formScreen);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

downloadBtn.addEventListener('click', () => {
  const recipient = form.recipient.value.trim() || 'לכבוד';
  const fileName = `${sanitizeFileName(`דרישת תשלום ${recipient}`)}.jpg`;
  const target = document.querySelector('.preview-card');

  html2canvas(target, {
    scale: 2,
    backgroundColor: '#ffffff'
  }).then((canvas) => {
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/jpeg', 0.95);
    link.download = fileName;
    link.click();
  });
});

form.querySelectorAll('input, textarea').forEach((input) => {
  input.addEventListener('input', () => {
    input.classList.remove('invalid');
  });
});
