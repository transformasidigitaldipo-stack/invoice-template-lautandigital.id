/**
 * Invoice Template Script
 * Created by lautandigital.id
 * https://lautandigital.id
 */

'use strict';

/* ─── Helpers ──────────────────────────────────────────────────── */
const formatRupiah = (num) =>
  'Rp ' + Math.round(num).toLocaleString('id-ID');

const parseNumber = (str) =>
  parseFloat((str || '0').replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;

const today = () => {
  const d = new Date();
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
};

const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
};


/* ─── Initial Data ──────────────────────────────────────────────── */
const DEFAULT_ITEMS = [
  { desc: 'Jasa Pembuatan Website',     qty: 1,  unit: 'paket', price: 8500000 },
  { desc: 'Desain UI/UX Aplikasi',      qty: 3,  unit: 'halaman', price: 1200000 },
  { desc: 'Maintenance Bulanan',        qty: 2,  unit: 'bulan', price: 750000 },
];


/* ─── State ─────────────────────────────────────────────────────── */
let items = DEFAULT_ITEMS.map((item, i) => ({ id: i + 1, ...item }));
let nextId = items.length + 1;


/* ─── DOM References ─────────────────────────────────────────────── */
const tbody        = document.getElementById('items-body');
const subtotalEl   = document.getElementById('subtotal');
const discountAmtEl= document.getElementById('discount-amount');
const taxAmtEl     = document.getElementById('tax-amount');
const grandTotalEl = document.getElementById('grand-total');
const discountPct  = document.getElementById('discount-pct');
const taxPct       = document.getElementById('tax-pct');
const statusBadge  = document.getElementById('status-badge');
const logoUpload   = document.getElementById('logo-upload');
const logoImg      = document.getElementById('company-logo-img');
const logoPlaceholder = document.getElementById('logo-placeholder');


/* ─── Render Table ──────────────────────────────────────────────── */
function renderTable() {
  tbody.innerHTML = '';
  items.forEach((item, index) => {
    const total = item.qty * item.price;
    const tr = document.createElement('tr');
    tr.dataset.id = item.id;

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td><span class="editable" contenteditable="true" data-field="desc">${item.desc}</span></td>
      <td class="cell-qty"><span class="editable" contenteditable="true" data-field="qty">${item.qty}</span></td>
      <td><span class="editable" contenteditable="true" data-field="unit">${item.unit}</span></td>
      <td class="cell-price"><span class="editable" contenteditable="true" data-field="price">${formatRupiah(item.price)}</span></td>
      <td class="cell-total">${formatRupiah(total)}</td>
      <td class="no-print" style="text-align:center;">
        <button class="btn-danger-icon" data-action="delete" title="Hapus baris">&#x2715;</button>
      </td>
    `;

    tbody.appendChild(tr);
  });

  recalc();
}


/* ─── Recalculate Totals ─────────────────────────────────────────── */
function recalc() {
  const subtotal = items.reduce((s, item) => s + item.qty * item.price, 0);
  const discount = parseNumber(discountPct.textContent);
  const tax      = parseNumber(taxPct.textContent);

  const discountAmt = subtotal * (discount / 100);
  const afterDisc   = subtotal - discountAmt;
  const taxAmt      = afterDisc * (tax / 100);
  const grand       = afterDisc + taxAmt;

  subtotalEl.textContent    = formatRupiah(subtotal);
  discountAmtEl.textContent = '- ' + formatRupiah(discountAmt);
  taxAmtEl.textContent      = formatRupiah(taxAmt);
  grandTotalEl.textContent  = formatRupiah(grand);
}


/* ─── Add Row ────────────────────────────────────────────────────── */
function addRow() {
  items.push({ id: nextId++, desc: 'Deskripsi produk/jasa', qty: 1, unit: 'unit', price: 0 });
  renderTable();

  // Focus the desc cell of the new row
  const rows = tbody.querySelectorAll('tr');
  const lastRow = rows[rows.length - 1];
  const descCell = lastRow?.querySelector('[data-field="desc"]');
  if (descCell) {
    descCell.focus();
    const range = document.createRange();
    range.selectNodeContents(descCell);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
  }
}


/* ─── Delete Row ─────────────────────────────────────────────────── */
function deleteRow(id) {
  items = items.filter(item => item.id !== id);
  renderTable();
}


/* ─── Commit Cell Edit ───────────────────────────────────────────── */
function commitEdit(cell, rowId) {
  const field = cell.dataset.field;
  const item  = items.find(i => i.id === rowId);
  if (!item) return;

  if (field === 'desc') {
    item.desc = cell.textContent.trim() || 'Deskripsi';
  } else if (field === 'qty') {
    item.qty = parseNumber(cell.textContent) || 1;
  } else if (field === 'unit') {
    item.unit = cell.textContent.trim() || 'unit';
  } else if (field === 'price') {
    item.price = parseNumber(cell.textContent);
  }

  // Re-render only the total cell of this row without re-rendering whole table
  const tr = tbody.querySelector(`tr[data-id="${rowId}"]`);
  if (tr) {
    const totalCell = tr.querySelector('.cell-total');
    if (totalCell) totalCell.textContent = formatRupiah(item.qty * item.price);

    // Restore formatted price after editing
    if (field === 'price') {
      cell.textContent = formatRupiah(item.price);
      placeCaretAtEnd(cell);
    }
    if (field === 'qty') {
      cell.textContent = item.qty;
    }
  }

  recalc();
}

function placeCaretAtEnd(el) {
  el.focus();
  const range = document.createRange();
  const sel   = window.getSelection();
  range.selectNodeContents(el);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
}


/* ─── Status Badge Cycle ─────────────────────────────────────────── */
const STATUSES = [
  { label: 'BELUM DIBAYAR', cls: '' },
  { label: 'SUDAH DIBAYAR', cls: 'paid' },
  { label: 'JATUH TEMPO',   cls: 'overdue' },
];
let statusIdx = 0;

statusBadge.addEventListener('click', () => {
  statusIdx = (statusIdx + 1) % STATUSES.length;
  const s = STATUSES[statusIdx];
  statusBadge.textContent = s.label;
  statusBadge.className = 'status-badge ' + s.cls;
});


/* ─── Logo Upload ────────────────────────────────────────────────── */
logoUpload.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    logoImg.src = ev.target.result;
    logoImg.style.display = 'block';
    logoPlaceholder.style.display = 'none';
  };
  reader.readAsDataURL(file);
});


/* ─── Table Event Delegation ─────────────────────────────────────── */
tbody.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action="delete"]');
  if (btn) {
    const tr = btn.closest('tr');
    const id = parseInt(tr?.dataset.id);
    if (!isNaN(id)) deleteRow(id);
  }
});

tbody.addEventListener('blur', (e) => {
  const cell = e.target.closest('[data-field]');
  if (!cell) return;
  const tr = cell.closest('tr');
  const id = parseInt(tr?.dataset.id);
  if (!isNaN(id)) commitEdit(cell, id);
}, true);

tbody.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    e.target.blur();
  }
});

// Clear price formatting on focus
tbody.addEventListener('focus', (e) => {
  const cell = e.target.closest('[data-field="price"]');
  if (!cell) return;
  const tr = cell.closest('tr');
  const id = parseInt(tr?.dataset.id);
  const item = items.find(i => i.id === id);
  if (item) {
    cell.textContent = item.price;
    placeCaretAtEnd(cell);
  }
}, true);


/* ─── Discount & Tax Live Recalc ─────────────────────────────────── */
[discountPct, taxPct].forEach(el => {
  el.addEventListener('input', recalc);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
});


/* ─── Print ──────────────────────────────────────────────────────── */
document.getElementById('btn-print').addEventListener('click', () => {
  window.print();
});


/* ─── Reset ──────────────────────────────────────────────────────── */
document.getElementById('btn-reset').addEventListener('click', () => {
  if (!confirm('Reset semua data ke nilai awal?')) return;
  location.reload();
});


/* ─── Init ───────────────────────────────────────────────────────── */
document.getElementById('add-row-btn-alias')?.remove();
document.getElementById('btn-add-row').addEventListener('click', addRow);

document.getElementById('invoice-date').textContent = today();
document.getElementById('invoice-due').textContent  = addDays(30);

renderTable();
