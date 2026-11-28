/* NexCore shared JS — toast, notification center, modal forms,
   generic table search + empty states, pending-approval actions.
   Vanilla JS, sample data in memory only. Loaded after each page's
   own inline script. */
(function () {
  'use strict';

  
/* ---------------- Theme (dark / light) ----------------
   Manual toggle in the topbar (moon / sun). Choice is saved in
   localStorage under 'nexcore_theme'; with no saved choice the
   theme is always light (OS preference is not used). The <head> boot
   script applies the choice before first paint; this module only
   renders the button and handles clicks. */
(function () {
  'use strict';
  var KEY = 'nexcore_theme';
  var MOON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var SUN = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  function current() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function paint() {
    var dark = current() === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.innerHTML = dark ? SUN : MOON;
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('title', dark ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }
  function setTheme(mode) {
    try { localStorage.setItem(KEY, mode); } catch (e) {}
    document.documentElement.setAttribute('data-theme', mode);
    paint();
  }
  window.NexTheme = {
    get: current,
    set: setTheme,
    toggle: function () { setTheme(current() === 'dark' ? 'light' : 'dark'); }
  };
  function inject() {
    var bar = document.querySelector('.topbar-right');
    if (!bar) { paint(); return; }
    if (!bar.querySelector('[data-theme-toggle]')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-btn theme-toggle';
      btn.setAttribute('data-theme-toggle', '1');
      btn.addEventListener('click', function () { window.NexTheme.toggle(); });
      var avatar = bar.querySelector('.avatar');
      if (avatar) bar.insertBefore(btn, avatar);
      else bar.appendChild(btn);
    }
    paint();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();

/* ---------------- Toast ---------------- */
  var toastEl = document.getElementById('toast');
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'toast'; toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
  }
  window.NexToast = toast;

  /* ---------------- Helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function fmtDate(iso) {
    if (!iso) return '—';
    var p = iso.split('-');
    if (p.length !== 3) return iso;
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function todayStr() { return '28 Nov 2026'; }
  function money(v) {
    v = String(v == null ? '' : v).trim();
    if (!v) return '—';
    if (/^rp/i.test(v)) return v;
    return 'Rp ' + v;
  }
  function bumpCount(section) {
    if (!section) return;
    var c = section.querySelector('.count');
    if (!c) return;
    c.textContent = c.textContent.replace(/\d+/, function (n) { return String(parseInt(n, 10) + 1); });
  }

  /* ---------------- Notification center ---------------- */
  var MODULE = (document.body && document.body.getAttribute('data-module')) || 'home';
  var NOTIFS = {
    home: [
      { ic: '✓', t: 'RFQ/2026/0118 — winner ready to select', s: 'All 3 vendors replied. PT Sumber Baja Nusantara scores highest (88).', w: 'Procurement · Today, 08:47' },
      { ic: '!', t: 'Low stock: Conveyor belt 800 mm', s: 'Only 1 unit available at Jakarta Warehouse. Reorder point is 100 m.', w: 'Inventory · Today, 07:30' },
      { ic: '◷', t: 'PO/2026/0091 is 3 days late', s: 'PT Global Steelindo — expected 22 Nov 2026, partially received.', w: 'Procurement · Yesterday' },
      { ic: '!', t: 'Invoice INV/2026/0185 overdue 18 days', s: 'PT Sinar Abadi — Rp 274,6 jt. Credit limit already exceeded.', w: 'Accounting · Yesterday' },
      { ic: '✓', t: 'JE/2026/0137 needs your approval', s: 'Manual adjustment — accrual, Rp 12,5 jt, entered by Dewi L.', w: 'Accounting · Mon, 24 Nov' }
    ],
    procurement: [
      { ic: '✓', t: 'RFQ/2026/0118 — winner ready to select', s: 'All 3 vendors replied. PT Sumber Baja Nusantara scores highest (88).', w: 'Today, 08:47' },
      { ic: '◷', t: 'PO/2026/0091 is 3 days late', s: 'PT Global Steelindo — expected 22 Nov 2026, partially received.', w: 'Yesterday' },
      { ic: '!', t: 'RFQ/2026/0112 deadline passed', s: 'Industrial lubricant, 40 drums — no quotation received yet.', w: '25 Nov 2026' },
      { ic: '✓', t: '3-way match passed for PO/2026/0084', s: 'Vendor bill VB/2026/0096 matched PO and goods receipt.', w: 'Mon, 24 Nov' },
      { ic: '✓', t: 'RFQ/2026/0115 — winner selected', s: 'Dewi Lestari selected PT Sumber Baja Nusantara (Rp 386,7 jt).', w: 'Today, 09:12' }
    ],
    inventory: [
      { ic: '!', t: 'Low stock: Conveyor belt 800 mm', s: 'Only 1 unit available at Jakarta Warehouse. Reorder point is 100 m.', w: 'Today, 07:30' },
      { ic: '!', t: 'Out of stock: Industrial lubricant ISO 68', s: '0 drums at Jakarta Warehouse. Suggested PO created from RFQ/2026/0112.', w: 'Today, 07:30' },
      { ic: '!', t: 'Low stock: Welding electrode E6013', s: '5 available at Plant 2 — Cikarang. Reorder point is 10 kg.', w: 'Yesterday' },
      { ic: '↔', t: 'Transfer TRF/2026/0140 waiting approval', s: 'HQ — Jakarta → Plant 2 — Cikarang, 3 lines, IT equipment.', w: '24 Nov 2026' },
      { ic: '✓', t: 'Goods received for PO/2026/0087', s: 'Steel plate & hose received at Jakarta Warehouse.', w: 'Yesterday, 11:05' }
    ],
    sales: [
      { ic: '!', t: 'PT Sinar Abadi exceeded credit limit', s: 'Receivables Rp 812,4 jt vs limit Rp 800 jt. SO/2026/0040 is on credit hold.', w: 'Mon, 24 Nov' },
      { ic: '◷', t: 'SO/2026/0041 delivery late', s: 'PT Sinar Abadi — delivery was due 26 Nov 2026, partially delivered.', w: 'Yesterday' },
      { ic: '✓', t: 'Quotation QT/2026/0211 accepted', s: 'PT Maju Bersama accepted. SO/2026/0042 confirmed (Rp 486,5 jt).', w: 'Today, 10:02' },
      { ic: '!', t: '5 invoices unpaid — Rp 348 jt', s: 'Oldest is 18 days overdue (INV/2026/0185, PT Sinar Abadi).', w: 'Today' }
    ],
    accounting: [
      { ic: '!', t: 'Invoice INV/2026/0185 overdue 18 days', s: 'PT Sinar Abadi — Rp 274,6 jt. Follow up before month-end close.', w: 'Yesterday' },
      { ic: '✓', t: 'JE/2026/0137 needs your approval', s: 'Manual adjustment — accrual, Rp 12,5 jt, entered by Dewi L.', w: 'Mon, 24 Nov' },
      { ic: '◷', t: 'Vendor bill VB/2026/0094 due 06 Dec', s: 'PT Global Steelindo — Rp 264,8 jt, partially received.', w: 'This week' },
      { ic: '✓', t: 'Bank reconciliation completed', s: 'BCA Operational — no outstanding items.', w: 'Yesterday, 16:40' },
      { ic: '✓', t: 'Invoice INV/2026/0188 posted', s: 'From SO/2026/0042 — PT Maju Bersama, Rp 486,5 jt.', w: 'Today, 10:14' }
    ],
    dashboards: [
      { ic: '✓', t: 'RFQ/2026/0118 — winner ready to select', s: 'All 3 vendors replied. PT Sumber Baja Nusantara scores highest (88).', w: 'Procurement · Today, 08:47' },
      { ic: '!', t: 'Low stock: Conveyor belt 800 mm', s: 'Only 1 unit available at Jakarta Warehouse.', w: 'Inventory · Today, 07:30' },
      { ic: '◷', t: 'PO/2026/0091 is 3 days late', s: 'PT Global Steelindo — expected 22 Nov 2026.', w: 'Procurement · Yesterday' },
      { ic: '!', t: 'Invoice INV/2026/0185 overdue 18 days', s: 'PT Sinar Abadi — Rp 274,6 jt.', w: 'Accounting · Yesterday' },
      { ic: '✓', t: 'JE/2026/0137 needs your approval', s: 'Manual adjustment — accrual, Rp 12,5 jt.', w: 'Accounting · Mon, 24 Nov' }
    ]
  };
  var notifs = NOTIFS[MODULE] || NOTIFS.home;
  var unread = notifs.length;

  var panel = document.createElement('div');
  panel.className = 'notif-panel'; panel.id = 'notifPanel';
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Notifications');
  function renderNotifs() {
    var html = '<div class="notif-head"><h3>Notifications</h3>' +
      '<button type="button" id="markAllRead">Mark all read</button></div><ul class="notif-list">';
    notifs.forEach(function (n, i) {
      html += '<li class="' + (n.read ? '' : 'unread') + '" data-nidx="' + i + '">' +
        '<span class="nt-ic">' + esc(n.ic) + '</span><div><div class="nt-t">' + esc(n.t) + '</div>' +
        '<div class="nt-s">' + esc(n.s) + '</div><div class="nt-w">' + esc(n.w) + '</div></div></li>';
    });
    html += '</ul>';
    panel.innerHTML = html;
    panel.querySelector('#markAllRead').addEventListener('click', function (e) {
      e.stopPropagation();
      notifs.forEach(function (n) { n.read = true; });
      unread = 0; renderNotifs(); updateBadge();
      toast('All notifications marked as read');
    });
    panel.querySelectorAll('.notif-list li').forEach(function (li) {
      li.addEventListener('click', function () {
        var n = notifs[parseInt(li.getAttribute('data-nidx'), 10)];
        if (!n.read) { n.read = true; unread = Math.max(0, unread - 1); li.classList.remove('unread'); updateBadge(); }
        panel.classList.remove('on');
        toast(n.t);
      });
    });
  }
  function updateBadge() {
    document.querySelectorAll('.notif-count').forEach(function (b) {
      b.style.display = unread ? '' : 'none';
      b.textContent = String(unread);
    });
    document.querySelectorAll('.bell-btn .dot').forEach(function (d) {
      d.style.display = unread ? '' : 'none';
    });
  }
  function addNotif(ic, t, s) {
    notifs.unshift({ ic: ic, t: t, s: s, w: 'Just now' });
    unread += 1; renderNotifs(); updateBadge();
  }
  window.NexNotify = addNotif;

  renderNotifs();
  document.body.appendChild(panel);
  document.querySelectorAll('button[aria-label="Notifications"]').forEach(function (bell) {
    bell.classList.add('bell-btn');
    if (!bell.querySelector('.notif-count')) {
      var badge = document.createElement('span');
      badge.className = 'notif-count'; badge.textContent = String(unread);
      bell.appendChild(badge);
    }
    bell.addEventListener('click', function (e) {
      e.stopPropagation();
      panel.classList.toggle('on');
    });
  });
  document.addEventListener('click', function (e) {
    if (panel.classList.contains('on') && !panel.contains(e.target)) panel.classList.remove('on');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { panel.classList.remove('on'); closeModal(); }
  });
  updateBadge();

  /* ---------------- Generic table search + empty state ---------------- */
  document.querySelectorAll('input[data-search-table]').forEach(function (input) {
    var table = document.getElementById(input.getAttribute('data-search-table'));
    if (!table) return;
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      var visible = 0;
      table.querySelectorAll('tbody tr').forEach(function (row) {
        if (row.classList.contains('nex-empty')) return;
        var show = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
        row.style.display = show ? '' : 'none';
        if (show) visible += 1;
      });
      var old = table.querySelector('tr.nex-empty');
      if (old) old.remove();
      if (visible === 0) {
        var cols = table.querySelectorAll('thead th').length || 6;
        var tr = document.createElement('tr');
        tr.className = 'nex-empty';
        tr.innerHTML = '<td colspan="' + cols + '"><div class="empty-state">' +
          '<span class="es-ic">&#128269;</span><b>No results found</b>' +
          '<span>Nothing matches &ldquo;' + esc(input.value.trim()) + '&rdquo;. Try a different search or clear the filter.</span>' +
          '</div></td>';
        table.querySelector('tbody').appendChild(tr);
      }
    });
  });

  /* ---------------- Pending approvals ---------------- */
  document.querySelectorAll('.approvals [data-approve], .approvals [data-reject]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var li = btn.closest('li');
      var title = (li.querySelector('.ap-t') || {}).textContent || 'Item';
      var ok = btn.hasAttribute('data-approve');
      li.classList.add('decided');
      var done = document.createElement('span');
      done.className = 'ap-done';
      done.textContent = ok ? '✓ Approved' : '✕ Rejected';
      li.querySelector('.ap-btns').replaceWith(done);
      var pill = li.closest('.panel') && li.closest('.panel').querySelector('[data-pending-count]');
      if (pill) {
        var n = parseInt((pill.textContent.match(/\d+/) || ['0'])[0], 10);
        pill.textContent = Math.max(0, n - 1) + ' pending';
      }
      toast((ok ? 'Approved: ' : 'Rejected: ') + title);
      addNotif(ok ? '✓' : '✕', (ok ? 'Approved: ' : 'Rejected: ') + title, 'Decided by you · Just now');
    });
  });

  /* ---------------- Modal form engine ---------------- */
  var counters = { rfq: 119, po: 96, so: 43, je: 143, inv: 189, vb: 97, trf: 143 };
  function nextRef(kind, prefix) {
    var n = counters[kind]++;
    return prefix + String(n).padStart(4, '0');
  }

  var VENDORS = ['PT Sumber Baja Nusantara', 'PT Global Steelindo', 'CV Mitra Teknik Sejahtera', 'PT Aneka Kimia Raya', 'PT Digital Nusantara'];
  var CUSTOMERS = ['PT Maju Bersama', 'PT Sinar Abadi', 'CV Cahaya Timur', 'PT Delta Jaya', 'PT Nusantara Steel'];
  var ACCOUNTS = ['120001 · Trade Receivables', '130001 · Inventory — Raw Materials', '210001 · Trade Payables', '1100.001 · Bank Mandiri — Operational', '410001 · Revenue — Overburden (BCM)', '610001 · Salaries & Wages', '610002 · Utilities Accrual', '160004 · Accumulated Depreciation'];
  var WAREHOUSES = ['Jakarta Warehouse', 'Plant 2 — Cikarang', 'Fleet Depot — Bekasi', 'HQ — Jakarta'];
  var PRODUCTS = ['Steel plate SS400 12 mm', 'Hydraulic hose 2SN DN25', 'Conveyor belt 800 mm', 'Industrial lubricant ISO 68', 'Excavator filter kit', 'Safety helmet, white'];

  var FORMS = {
    rfq: {
      title: 'New Request for Quotation', sub: 'An RFQ is sent to vendors to collect quotations before a purchase order.',
      target: '#rfqTable tbody',
      fields: [
        { key: 'subject', label: 'Subject', type: 'text', required: true, full: true, ph: 'e.g. Steel plate & hydraulic hose — Plant 2' },
        { key: 'vendor', label: 'Vendor', type: 'select', required: true, options: VENDORS.concat(['All 3 preferred vendors']) },
        { key: 'buyer', label: 'Buyer', type: 'select', required: true, options: ['Fachrian Albar', 'Dewi Lestari', 'Raka Pratama'] },
        { key: 'deadline', label: 'Quotation deadline', type: 'date', required: true },
        { key: 'item', label: 'Main item', type: 'text', required: true, ph: 'e.g. Steel plate SS400 12 mm' },
        { key: 'qty', label: 'Quantity', type: 'number', required: true, ph: 'e.g. 40' }
      ],
      row: function (v) {
        var ref = nextRef('rfq', 'RFQ/2026/');
        return '<tr class="clickable"><td data-k="Reference"><span class="ref">' + ref + '</span></td>' +
          '<td data-k="Subject"><span class="cell-main">' + esc(v.subject) + '</span><div class="cell-sub">' + esc(v.item) + ' × ' + esc(v.qty) + ' · Manual entry</div></td>' +
          '<td data-k="Vendors">' + (v.vendor.indexOf('All') === 0 ? '3 vendors' : '1 vendor') + '</td>' +
          '<td data-k="Order date">' + todayStr() + '</td>' +
          '<td data-k="Deadline">' + fmtDate(v.deadline) + '</td>' +
          '<td data-k="Buyer">' + esc(v.buyer.split(' ')[0]) + ' ' + esc((v.buyer.split(' ')[1] || '')[0] || '') + '.</td>' +
          '<td class="num" data-k="Best offer">—</td>' +
          '<td data-k="Status"><span class="pill gray">Draft</span></td></tr>';
      },
      success: function (v) { return 'RFQ created — ' + v.subject; },
      notify: function (v) { return ['✓', 'New RFQ created', v.subject + ' · deadline ' + fmtDate(v.deadline)]; }
    },
    po: {
      title: 'New Purchase Order', sub: 'Created from a winning quotation, or as a direct order.',
      target: '#poTable tbody',
      fields: [
        { key: 'vendor', label: 'Vendor', type: 'select', required: true, options: VENDORS },
        { key: 'source', label: 'Source RFQ', type: 'text', ph: 'e.g. RFQ/2026/0118 (leave blank for direct order)' },
        { key: 'expected', label: 'Expected delivery', type: 'date', required: true },
        { key: 'total', label: 'Total (Rp)', type: 'text', required: true, ph: 'e.g. 148,2 jt' }
      ],
      row: function (v) {
        var ref = nextRef('po', 'PO/2026/');
        return '<tr><td data-k="Reference"><span class="ref">' + ref + '</span></td>' +
          '<td data-k="Vendor"><span class="cell-main">' + esc(v.vendor) + '</span><div class="cell-sub">' + (v.source ? 'From ' + esc(v.source) : 'Direct order') + '</div></td>' +
          '<td data-k="Expected">' + fmtDate(v.expected) + '</td>' +
          '<td class="num" data-k="Total">' + money(v.total) + '</td>' +
          '<td data-k="Receipt">Nothing received</td><td data-k="Bill">Not billed</td>' +
          '<td data-k="Status"><span class="pill gray">Draft</span></td></tr>';
      },
      success: function (v) { return 'Purchase order created for ' + v.vendor; },
      notify: function (v) { return ['✓', 'New purchase order created', v.vendor + ' · ' + money(v.total) + ' · expected ' + fmtDate(v.expected)]; }
    },
    vendor: {
      title: 'New Vendor', sub: 'Vendors are invited to RFQs and rated on delivery performance.',
      target: '#vendorTable tbody',
      fields: [
        { key: 'name', label: 'Vendor name', type: 'text', required: true, full: true, ph: 'e.g. PT Contoh Supplier' },
        { key: 'category', label: 'Category', type: 'select', required: true, options: ['Steel & metals', 'Machinery parts', 'Chemicals', 'IT equipment', 'PPE & safety'] },
        { key: 'city', label: 'City', type: 'text', required: true, ph: 'e.g. Jakarta' },
        { key: 'website', label: 'Website', type: 'text', ph: 'e.g. contoh.co.id' }
      ],
      row: function (v) {
        return '<tr><td data-k="Vendor"><span class="cell-main">' + esc(v.name) + '</span><div class="cell-sub">' + esc(v.website || '—') + '</div></td>' +
          '<td data-k="Category">' + esc(v.category) + '</td><td data-k="City">' + esc(v.city) + '</td>' +
          '<td class="num" data-k="Open orders">0</td><td class="num" data-k="On-time">—</td>' +
          '<td data-k="Rating"><span class="pill amber">Under review</span></td></tr>';
      },
      success: function (v) { return 'Vendor added — ' + v.name; },
      notify: function (v) { return ['✓', 'New vendor registered', v.name + ' · ' + v.category + ' · ' + v.city]; }
    },
    product: {
      title: 'New Product', sub: 'Products are tracked per warehouse with a reorder point.',
      target: '#prodTable tbody',
      fields: [
        { key: 'name', label: 'Product name', type: 'text', required: true, full: true, ph: 'e.g. Steel plate SS400 10 mm' },
        { key: 'code', label: 'Code', type: 'text', required: true, ph: 'e.g. STL-SS400-10' },
        { key: 'category', label: 'Category', type: 'select', required: true, options: ['Steel & metals', 'Machinery parts', 'Chemicals', 'Spare parts', 'PPE & safety', 'Consumables', 'IT equipment'] },
        { key: 'uom', label: 'Unit of measure', type: 'select', required: true, options: ['pcs', 'sheet', 'm', 'drum', 'kit', 'kg', 'lot'] },
        { key: 'reorder', label: 'Reorder point', type: 'number', required: true, ph: 'e.g. 20' },
        { key: 'cost', label: 'Avg. cost (Rp)', type: 'text', required: true, ph: 'e.g. 2,1 jt' }
      ],
      row: function (v) {
        return '<tr><td data-k="Code"><span class="ref">' + esc(v.code.toUpperCase()) + '</span></td>' +
          '<td data-k="Product"><span class="cell-main">' + esc(v.name) + '</span></td>' +
          '<td data-k="Category">' + esc(v.category) + '</td><td data-k="UoM">' + esc(v.uom) + '</td>' +
          '<td class="num" data-k="Reorder">' + esc(v.reorder) + '</td>' +
          '<td class="num" data-k="Cost">' + money(v.cost) + '</td></tr>';
      },
      success: function (v) { return 'Product added — ' + v.name; },
      notify: function (v) { return ['✓', 'New product added', v.name + ' (' + v.code.toUpperCase() + ') · reorder point ' + v.reorder]; }
    },
    adjustment: {
      title: 'New Stock Adjustment', sub: 'Correct on-hand stock after a count or damage. Posts a journal to Accounting.',
      target: null,
      fields: [
        { key: 'product', label: 'Product', type: 'select', required: true, options: PRODUCTS },
        { key: 'warehouse', label: 'Warehouse', type: 'select', required: true, options: WAREHOUSES },
        { key: 'type', label: 'Adjustment', type: 'select', required: true, options: ['Increase', 'Decrease'] },
        { key: 'qty', label: 'Quantity', type: 'number', required: true, ph: 'e.g. 5' },
        { key: 'reason', label: 'Reason', type: 'text', required: true, full: true, ph: 'e.g. Stock count correction' }
      ],
      onSave: function (v) {
        var qty = parseInt(v.qty, 10) || 0;
        var done = false;
        document.querySelectorAll('#stockTable tbody tr').forEach(function (row) {
          if (done) return;
          var name = row.querySelector('.cell-main');
          if (name && name.textContent.trim() === v.product) {
            var cells = row.querySelectorAll('td.num');
            if (cells.length >= 3) {
              var onHand = parseInt(cells[0].textContent.replace(/\D/g, ''), 10) || 0;
              var avail = parseInt(cells[2].textContent.replace(/\D/g, ''), 10) || 0;
              var next = v.type === 'Increase' ? onHand + qty : Math.max(0, onHand - qty);
              var nextAv = v.type === 'Increase' ? avail + qty : Math.max(0, avail - qty);
              cells[0].textContent = String(next);
              cells[2].textContent = String(nextAv);
              var pill = row.querySelector('.pill');
              if (pill) {
                if (next === 0) { pill.className = 'pill gray'; pill.textContent = 'Out of stock'; }
                else if (next <= 5) { pill.className = 'pill amber'; pill.textContent = 'Low stock'; }
                else { pill.className = 'pill green'; pill.textContent = 'In stock'; }
              }
              done = true;
            }
          }
        });
        return done;
      },
      success: function (v) { return 'Stock adjusted — ' + v.product + ' (' + v.type.toLowerCase() + ' ' + v.qty + ')'; },
      notify: function (v) { return ['↔', 'Stock adjustment posted', v.product + ' · ' + v.type.toLowerCase() + ' ' + v.qty + ' · ' + v.warehouse]; }
    },
    transfer: {
      title: 'New Transfer', sub: 'Move stock between warehouses. Needs approval before shipping.',
      target: '#transferTable tbody',
      fields: [
        { key: 'product', label: 'Product', type: 'select', required: true, options: PRODUCTS },
        { key: 'from', label: 'From warehouse', type: 'select', required: true, options: WAREHOUSES },
        { key: 'to', label: 'To warehouse', type: 'select', required: true, options: WAREHOUSES },
        { key: 'date', label: 'Requested date', type: 'date', required: true },
        { key: 'lines', label: 'Lines', type: 'number', required: true, ph: 'e.g. 1' }
      ],
      row: function (v) {
        var ref = nextRef('trf', 'TRF/2026/');
        return '<tr><td data-k="Reference"><span class="ref">' + ref + '</span></td>' +
          '<td data-k="Route"><span class="cell-main">' + esc(v.from) + ' &rarr; ' + esc(v.to) + '</span><div class="cell-sub">' + esc(v.product) + '</div></td>' +
          '<td data-k="Items">' + esc(v.lines) + ' line' + (v.lines === '1' ? '' : 's') + '</td>' +
          '<td data-k="Requested">' + fmtDate(v.date) + '</td>' +
          '<td data-k="Status"><span class="pill gray">Draft</span></td></tr>';
      },
      success: function (v) { return 'Transfer created — ' + v.from + ' → ' + v.to; },
      notify: function (v) { return ['↔', 'New transfer created', v.from + ' → ' + v.to + ' · ' + v.product]; }
    },
    warehouse: {
      title: 'New Warehouse', sub: 'A warehouse groups stock locations for one site.',
      target: '#warehouseTable tbody',
      fields: [
        { key: 'name', label: 'Warehouse name', type: 'text', required: true, full: true, ph: 'e.g. Plant 3 — Bekasi' },
        { key: 'code', label: 'Code', type: 'text', required: true, ph: 'e.g. WH-BKS-05' },
        { key: 'location', label: 'Location (city)', type: 'text', required: true, ph: 'e.g. Bekasi' }
      ],
      row: function (v) {
        return '<tr><td data-k="Warehouse"><span class="cell-main">' + esc(v.name) + '</span><div class="cell-sub">' + esc(v.code.toUpperCase()) + '</div></td>' +
          '<td data-k="Location">' + esc(v.location) + '</td>' +
          '<td class="num" data-k="Products">0</td><td class="num" data-k="Value">Rp 0</td>' +
          '<td data-k="Status"><span class="pill green">Active</span></td></tr>';
      },
      success: function (v) { return 'Warehouse added — ' + v.name; },
      notify: function (v) { return ['✓', 'New warehouse added', v.name + ' · ' + v.location]; }
    },
    salesorder: {
      title: 'New Sales Order', sub: 'Credit check and stock availability (ATP) run automatically before confirmation.',
      target: '#orderTable tbody',
      fields: [
        { key: 'customer', label: 'Customer', type: 'select', required: true, options: CUSTOMERS },
        { key: 'product', label: 'Main product', type: 'select', required: true, options: PRODUCTS },
        { key: 'qty', label: 'Quantity', type: 'number', required: true, ph: 'e.g. 50' },
        { key: 'delivery', label: 'Delivery date', type: 'date', required: true },
        { key: 'total', label: 'Total (Rp)', type: 'text', required: true, ph: 'e.g. 120,5 jt' }
      ],
      row: function (v) {
        var ref = nextRef('so', 'SO/2026/');
        return '<tr class="clickable"><td data-k="Reference"><span class="ref">' + ref + '</span></td>' +
          '<td data-k="Customer"><span class="cell-main">' + esc(v.customer) + '</span><div class="cell-sub">' + esc(v.product) + ' × ' + esc(v.qty) + '</div></td>' +
          '<td data-k="Order date">' + todayStr() + '</td>' +
          '<td data-k="Delivery">' + fmtDate(v.delivery) + '</td>' +
          '<td class="num" data-k="Total">' + money(v.total) + '</td>' +
          '<td data-k="Status"><span class="pill gray">Quotation</span></td></tr>';
      },
      success: function (v) { return 'Sales order created for ' + v.customer; },
      notify: function (v) { return ['✓', 'New sales order created', v.customer + ' · ' + money(v.total) + ' · delivery ' + fmtDate(v.delivery)]; }
    },
    customer: {
      title: 'New Customer', sub: 'Customers get payment terms and a credit limit.',
      target: '#customerTable tbody',
      fields: [
        { key: 'name', label: 'Customer name', type: 'text', required: true, full: true, ph: 'e.g. PT Contoh Pelanggan' },
        { key: 'city', label: 'City', type: 'text', required: true, ph: 'e.g. Jakarta' },
        { key: 'terms', label: 'Payment terms', type: 'select', required: true, options: ['Net 30', 'Net 14', 'COD'] },
        { key: 'limit', label: 'Credit limit (Rp)', type: 'text', required: true, ph: 'e.g. 500 jt' }
      ],
      row: function (v) {
        return '<tr><td data-k="Customer"><span class="cell-main">' + esc(v.name) + '</span><div class="cell-sub">—</div></td>' +
          '<td data-k="City">' + esc(v.city) + '</td><td data-k="Terms">' + esc(v.terms) + '</td>' +
          '<td class="num" data-k="Limit">' + money(v.limit) + '</td>' +
          '<td class="num" data-k="Receivables">Rp 0</td>' +
          '<td data-k="Status"><span class="pill blue">New</span></td></tr>';
      },
      success: function (v) { return 'Customer added — ' + v.name; },
      notify: function (v) { return ['✓', 'New customer registered', v.name + ' · ' + v.city + ' · ' + v.terms]; }
    },
    journal: {
      title: 'New Journal Entry', sub: 'Manual journals need approval before posting. Debits must equal credits.',
      target: '#journalTable tbody',
      fields: [
        { key: 'date', label: 'Date', type: 'date', required: true },
        { key: 'description', label: 'Description', type: 'text', required: true, full: true, ph: 'e.g. Manual adjustment — accrual' },
        { key: 'debit', label: 'Debit account', type: 'select', required: true, options: ACCOUNTS },
        { key: 'credit', label: 'Credit account', type: 'select', required: true, options: ACCOUNTS },
        { key: 'amount', label: 'Amount (Rp)', type: 'text', required: true, ph: 'e.g. 12,5 jt' }
      ],
      validate: function (v) {
        if (v.debit && v.debit === v.credit) return { key: 'credit', msg: 'Credit account must differ from the debit account.' };
        return null;
      },
      row: function (v) {
        var ref = nextRef('je', 'JE/2026/');
        return '<tr><td data-k="Journal"><span class="ref">' + ref + '</span></td>' +
          '<td data-k="Source"><span class="cell-main">' + esc(v.description) + '</span><div class="cell-sub">Manual entry · needs approval</div></td>' +
          '<td data-k="Date">' + fmtDate(v.date) + '</td>' +
          '<td data-k="Account">' + esc(v.debit) + '</td>' +
          '<td class="num" data-k="Debit">' + money(v.amount) + '</td>' +
          '<td class="num" data-k="Credit">—</td>' +
          '<td data-k="Status"><span class="pill amber">Draft</span></td></tr>';
      },
      success: function (v) { return 'Journal entry created — ' + money(v.amount) + ' (draft, needs approval)'; },
      notify: function (v) { return ['✓', 'New journal entry (draft)', v.description + ' · ' + money(v.amount) + ' · needs approval']; }
    },
    invoice: {
      title: 'New Invoice', sub: 'Customer invoices create receivables; vendor bills create payables.',
      target: '#invoiceTable tbody',
      fields: [
        { key: 'partner', label: 'Partner', type: 'select', required: true, options: CUSTOMERS.concat(VENDORS) },
        { key: 'type', label: 'Type', type: 'select', required: true, options: ['Customer invoice', 'Vendor bill'] },
        { key: 'due', label: 'Due date', type: 'date', required: true },
        { key: 'total', label: 'Total (Rp)', type: 'text', required: true, ph: 'e.g. 96,4 jt' }
      ],
      row: function (v) {
        var ref = v.type === 'Vendor bill' ? nextRef('vb', 'VB/2026/') : nextRef('inv', 'INV/2026/');
        return '<tr><td data-k="Invoice"><span class="ref">' + ref + '</span></td>' +
          '<td data-k="Partner"><span class="cell-main">' + esc(v.partner) + '</span><div class="cell-sub">' + esc(v.type) + '</div></td>' +
          '<td data-k="Type">' + esc(v.type) + '</td><td data-k="Due">' + fmtDate(v.due) + '</td>' +
          '<td class="num" data-k="Total">' + money(v.total) + '</td>' +
          '<td data-k="Status"><span class="pill gray">Draft</span></td></tr>';
      },
      success: function (v) { return 'Invoice created for ' + v.partner; },
      notify: function (v) { return ['✓', 'New invoice created', v.partner + ' · ' + money(v.total) + ' · due ' + fmtDate(v.due)]; }
    },
    account: {
      title: 'New Account', sub: 'Accounts follow the company chart of accounts numbering.',
      target: '#coaTable tbody',
      fields: [
        { key: 'code', label: 'Code', type: 'text', required: true, ph: 'e.g. 610003' },
        { key: 'name', label: 'Account name', type: 'text', required: true, full: true, ph: 'e.g. Fuel & Lubricants' },
        { key: 'type', label: 'Type', type: 'select', required: true, options: ['Asset · Cash & bank', 'Asset · Receivables', 'Asset · Inventory', 'Liability · Payables', 'Revenue', 'Expense · HR', 'Expense · Operations'] },
        { key: 'balance', label: 'Opening balance (Rp)', type: 'text', required: true, ph: 'e.g. 0' }
      ],
      row: function (v) {
        return '<tr><td data-k="Code"><span class="ref">' + esc(v.code) + '</span></td>' +
          '<td data-k="Account"><span class="cell-main">' + esc(v.name) + '</span></td>' +
          '<td data-k="Type">' + esc(v.type) + '</td>' +
          '<td class="num" data-k="Balance">' + money(v.balance) + '</td>' +
          '<td data-k="Status"><span class="pill green">Active</span></td></tr>';
      },
      success: function (v) { return 'Account added — ' + v.code + ' · ' + v.name; },
      notify: function (v) { return ['✓', 'New account added', v.code + ' · ' + v.name]; }
    }
  };

  var backdrop = null;
  function closeModal() {
    if (backdrop) { backdrop.classList.remove('on'); backdrop.remove(); backdrop = null; }
  }
  function openForm(name) {
    var cfg = FORMS[name];
    if (!cfg) { toast('Form is not available in this prototype yet'); return; }
    closeModal();
    backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    var fieldsHtml = cfg.fields.map(function (f) {
      var input;
      if (f.type === 'select') {
        input = '<select id="mf-' + f.key + '" name="' + f.key + '">' +
          '<option value="">— Select —</option>' +
          f.options.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('') +
          '</select>';
      } else if (f.type === 'textarea') {
        input = '<textarea id="mf-' + f.key + '" name="' + f.key + '" placeholder="' + esc(f.ph || '') + '"></textarea>';
      } else {
        input = '<input id="mf-' + f.key + '" name="' + f.key + '" type="' + f.type + '" placeholder="' + esc(f.ph || '') + '"' +
          (f.type === 'date' ? ' value="2026-11-28"' : '') + ' />';
      }
      return '<div class="mfield' + (f.full ? ' full' : '') + '" data-field="' + f.key + '">' +
        '<label for="mf-' + f.key + '">' + esc(f.label) + (f.required ? ' <span class="req">*</span>' : '') + '</label>' +
        input + '<div class="err">' + (f.required ? 'This field is required.' : '') + '</div></div>';
    }).join('');
    backdrop.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(cfg.title) + '">' +
      '<h2>' + esc(cfg.title) + '</h2><div class="modal-sub">' + esc(cfg.sub) + '</div>' +
      '<form id="nexForm" novalidate><div class="mfields">' + fieldsHtml + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn" id="nexCancel">Cancel</button>' +
      '<button type="submit" class="btn primary">Save</button></div></form>' +
      '<p class="modal-note">Prototype — saved in this browser session only, sample data.</p></div>';
    document.body.appendChild(backdrop);
    requestAnimationFrame(function () { backdrop.classList.add('on'); });
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeModal(); });
    backdrop.querySelector('#nexCancel').addEventListener('click', closeModal);
    var form = backdrop.querySelector('#nexForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var values = {};
      var ok = true;
      cfg.fields.forEach(function (f) {
        var wrap = backdrop.querySelector('[data-field="' + f.key + '"]');
        var input = backdrop.querySelector('#mf-' + f.key);
        var v = (input.value || '').trim();
        values[f.key] = v;
        var bad = f.required && !v;
        wrap.classList.toggle('invalid', !!bad);
        input.classList.toggle('invalid', !!bad);
        if (bad) ok = false;
      });
      if (ok && cfg.validate) {
        var err = cfg.validate(values);
        if (err) {
          ok = false;
          var wrap = backdrop.querySelector('[data-field="' + err.key + '"]');
          var input = backdrop.querySelector('#mf-' + err.key);
          wrap.classList.add('invalid');
          input.classList.add('invalid');
          wrap.querySelector('.err').textContent = err.msg;
        }
      }
      if (!ok) { toast('Please complete the required fields'); return; }
      var target = cfg.target ? document.querySelector(cfg.target) : null;
      if (target) {
        target.insertAdjacentHTML('afterbegin', cfg.row(values));
        var section = target.closest('section');
        bumpCount(section);
        var empty = target.querySelector('tr.nex-empty');
        if (empty) empty.remove();
      }
      if (cfg.onSave) cfg.onSave(values);
      var n = cfg.notify(values);
      closeModal();
      toast(cfg.success(values));
      addNotif(n[0], n[1], n[2]);
    });
    var first = backdrop.querySelector('input, select, textarea');
    if (first) first.focus();
  }

  document.querySelectorAll('[data-form]').forEach(function (btn) {
    btn.addEventListener('click', function () { openForm(btn.getAttribute('data-form')); });
  });
  window.NexOpenForm = openForm;
})();

/* ---------------- Sign out (login gate) ----------------
   Adds a small Sign out button to every page topbar. Clears the
   demo auth flags set by the login page and returns to login. */
(function () {
  'use strict';
  function signOut() {
    try {
      sessionStorage.removeItem('nexcore_auth');
      localStorage.removeItem('nexcore_auth_remember');
    } catch (e) {}
    window.location.replace('index.html');
  }
  window.NexSignOut = signOut;
  function inject() {
    var bar = document.querySelector('.topbar-right');
    if (!bar || bar.querySelector('[data-logout]')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-logout', '1');
    btn.className = 'icon-btn';
    btn.title = 'Sign out';
    btn.setAttribute('aria-label', 'Sign out');
    btn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>';
    btn.addEventListener('click', signOut);
    bar.appendChild(btn);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject);
  } else {
    inject();
  }
})();
