/* engine.js - shared by seller.html, index.html, product.html, cart.html */
firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database(), auth = firebase.auth();
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const naira = n => '₦' + Number(n || 0).toLocaleString();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getCart = () => { try { return JSON.parse(localStorage.getItem('cart')) || {}; } catch { return {}; } };
const badge = () => $$('.cart-badge').forEach(b => b.textContent = Object.values(getCart()).reduce((a, n) => a + n, 0));
const setCart = c => { localStorage.setItem('cart', JSON.stringify(c)); badge(); };
badge();
const IMG = 'style="width:100%;height:100%;object-fit:cover"';

function shrink(file, max) {
  return new Promise(res => {
    const r = new FileReader();
    r.onload = () => { const i = new Image(); i.onload = () => {
      const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
      c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      res(c.toDataURL('image/jpeg', 0.72)); }; i.src = r.result; };
    r.readAsDataURL(file);
  });
}

/* ---------- BUYER: product grid (index.html) ---------- */
const grid = $('#productGrid');
if (grid) {
  let all = {}, cat = '';
  document.addEventListener('click', e => { const t = e.target.closest('[data-cat]'); if (!t) return; cat = t.dataset.cat; $$('.cat-tile').forEach(x => x.classList.toggle('on', x.dataset.cat === cat && cat !== '')); $('#shopTitle').textContent = cat || 'Top picks for you'; draw(); });
  const draw = () => {
    const q = ($('.search-bar input')?.value || '').toLowerCase();
    const list = Object.entries(all).filter(([, p]) => p.active !== false && p.qty > 0 && (!cat || p.category === cat) &&
      [p.name, p.category, p.brand].join(' ').toLowerCase().includes(q)).reverse();
    grid.innerHTML = list.length ? list.map(([id, p]) => `<article class="product-card">
      <a class="product-thumb" href="product.html?id=${id}">${p.thumb ? `<img src="${p.thumb}" alt="" ${IMG}>` : '<span class="img-placeholder">No photo</span>'}${p.qty <= 3 ? `<span class="stock-pill low">${p.qty} left</span>` : ''}</a>
      <div class="product-info"><div class="product-title">${esc(p.name)}</div><div class="product-price">${naira(p.price)}</div>
      <a class="btn btn-soft-green btn-block" href="product.html?id=${id}">View</a></div></article>`).join('')
      : '<p style="padding:24px;color:#5b6360">No products yet.</p>';
    const pc = $('.product-count'); if (pc) pc.textContent = `(${list.length} products found)`;
  };
  db.ref('products').on('value', s => { all = s.val() || {}; draw(); });
  $('.search-bar input')?.addEventListener('input', draw);
  $('.search-bar')?.addEventListener('submit', e => { e.preventDefault(); draw(); });
}

/* ---------- BUYER: product page (product.html?id=...) ---------- */
const pid = new URLSearchParams(location.search).get('id');
if ($('.detail-title') && pid) {
  let cur = null, qty = 1, imgs = null;
  db.ref('products/' + pid).on('value', async s => {
    const p = cur = s.val();
    if (!p) { $('.detail-title').textContent = 'This product is no longer available'; return; }
    document.title = p.name;
    $('.detail-title').textContent = p.name;
    $('.detail-price').textContent = naira(p.price);
    $('.detail-stock').textContent = p.qty > 0 ? `${p.qty} unit${p.qty > 1 ? 's' : ''} left` : 'Out of stock';
    $('.detail-meta').textContent = [p.category && 'Category: ' + p.category, p.brand && 'Brand: ' + p.brand].filter(Boolean).join('  |  ');
    $('#pCrumb').textContent = p.name; $('#pDesc').textContent = p.description || '';
    $('#pHigh').textContent = p.highlights || ''; $('#pSku').textContent = p.sku || ''; $('#pColor').textContent = p.color || '-';
    if (!imgs) {
      imgs = (await db.ref('images/' + pid).once('value')).val() || (p.thumb ? [p.thumb] : []);
      const show = i => $('.gallery-main').innerHTML = imgs[i] ? `<img src="${imgs[i]}" alt="" style="max-width:100%;max-height:100%">` : 'No photo';
      show(0);
      $('.gallery-thumbs').innerHTML = imgs.map((u, i) => `<img src="${u}" data-i="${i}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:4px;cursor:pointer">`).join('');
      $('.gallery-thumbs').onclick = e => e.target.dataset.i && show(+e.target.dataset.i);
    }
  });
  const [minus, plus] = $$('.qty button'), shown = $('.qty span');
  minus.onclick = () => { qty = Math.max(1, qty - 1); shown.textContent = qty; };
  plus.onclick = () => { qty = Math.min(cur?.qty || 1, qty + 1); shown.textContent = qty; };
  $('.buy-row .btn').onclick = e => {
    if (!cur || cur.qty < 1) return;
    const c = getCart(); c[pid] = Math.min((c[pid] || 0) + qty, cur.qty); setCart(c);
    e.target.textContent = 'Added to cart ✓'; setTimeout(() => e.target.textContent = 'Add to cart', 1500);
  };
}

/* ---------- BUYER: cart + Paystack (cart.html) ---------- */
const list = $('#cartList');
if (list) {
  let items = {};
  const total = () => Object.entries(getCart()).reduce((a, [id, n]) => a + (items[id] ? items[id].price * n : 0), 0);
  const render = () => {
    const c = getCart(), ids = Object.keys(c).filter(id => items[id]);
    $('#cartTitle').textContent = `Cart (${ids.length})`;
    list.innerHTML = ids.length ? ids.map(id => { const p = items[id]; return `<div class="cart-row">
      <div class="cart-thumb">${p.thumb ? `<img src="${p.thumb}" alt="" ${IMG}>` : ''}</div>
      <div><div class="cart-name">${esc(p.name)}</div><div class="cart-sub">${p.qty} in stock</div>
      <div class="qty"><button data-id="${id}" data-d="-1">−</button><span>${c[id]}</span><button data-id="${id}" data-d="1">+</button></div>
      <button class="cart-remove" data-id="${id}" data-d="0">Remove</button></div><div class="cart-price">${naira(p.price * c[id])}</div></div>`; }).join('')
      : '<p style="padding:16px;color:#5b6360">Your cart is empty.</p>';
    $$('.summary-row span:last-child').forEach((el, i) => { if (i !== 1) el.textContent = naira(total()); });
    $('#payBtn').textContent = `Pay ${naira(total())}`;
  };
  list.onclick = e => {
    const id = e.target.dataset.id; if (!id) return; const d = +e.target.dataset.d, c = getCart();
    if (d === 0) delete c[id]; else c[id] = Math.min(Math.max(1, c[id] + d), items[id].qty);
    setCart(c); render();
  };
  (async () => {
    const c = getCart();
    for (const id of Object.keys(c)) { const p = (await db.ref('products/' + id).once('value')).val(); if (p && p.qty > 0) items[id] = p; else delete c[id]; }
    setCart(c); render();
  })();
  $('#payBtn').onclick = () => {
    const email = $('#cEmail').value.trim(), phone = $('#cPhone').value.trim(), address = $('#cAddress').value.trim(), amount = total();
    if (!amount) return alert('Your cart is empty.');
    if (!email || !phone || !address) return alert('Enter your email, phone number and delivery address.');
    PaystackPop.setup({ key: PAYSTACK_PUBLIC_KEY, email, amount: amount * 100, currency: 'NGN',
      callback: r => placeOrder(r.reference, { email, phone, address }, amount), onClose: () => {} }).openIframe();
  };
  async function placeOrder(reference, who, amount) {
    const c = getCart(), lines = Object.keys(c).filter(id => items[id]).map(id => ({ id, name: items[id].name, price: items[id].price, qty: c[id] }));
    await db.ref('orders').push({ ...who, reference, total: amount, items: lines, status: 'paid', createdAt: firebase.database.ServerValue.TIMESTAMP });
    for (const l of lines) await db.ref(`products/${l.id}/qty`).transaction(q => Math.max(0, (q || 0) - l.qty));
    setCart({}); items = {}; render(); alert('Payment received. Thank you! Your order reference is ' + reference);
  }
}

/* ---------- SELLER: login, add product, stock, orders (seller.html) ---------- */
if ($('#stockBody')) {
  let started = false;
  $('#loginBtn').onclick = () => auth.signInWithEmailAndPassword($('#lEmail').value.trim(), $('#lPass').value)
    .catch(() => $('#loginMsg').textContent = 'Wrong email or password. Try again.');
  $('#logoutBtn').onclick = () => auth.signOut();
  auth.onAuthStateChanged(u => { $('#loginBox').style.display = u ? 'none' : 'flex'; if (u && !started) { started = true; start(); } });

  $$('.upload-box input').forEach(inp => inp.onchange = () => {
    const l = inp.parentElement, f = inp.files[0];
    if (f) { l.style.backgroundImage = `url(${URL.createObjectURL(f)})`; l.style.backgroundSize = 'cover'; l.style.color = 'transparent'; }
  });

  $('#submitProduct').onclick = async e => {
    const v = id => $('#' + id).value.trim(), files = $$('.upload-box input').map(i => i.files[0]).filter(Boolean);
    if (!v('p-name') || !v('p-price') || v('p-qty') === '' || $('#p-cat').selectedIndex < 1 || !files.length)
      return alert('Add at least one photo, a name, a category, a price and a quantity.');
    const btn = e.target; btn.disabled = true; btn.textContent = 'Publishing...';
    try {
      const imgs = await Promise.all(files.map(f => shrink(f, 800))), thumb = await shrink(files[0], 320), ref = db.ref('products').push();
      await ref.set({ name: v('p-name'), category: $('#p-cat').value, brand: v('p-brand'), color: v('p-color'), price: +v('p-price'), qty: +v('p-qty'),
        description: v('p-desc'), highlights: v('p-high'), sku: 'SKU' + ref.key.slice(-6).toUpperCase(), active: true, thumb, createdAt: firebase.database.ServerValue.TIMESTAMP });
      await db.ref('images/' + ref.key).set(imgs);
      $$('.field input, .field textarea').forEach(i => i.value = ''); $('#p-cat').selectedIndex = 0;
      $$('.upload-box').forEach(l => { l.style.backgroundImage = ''; l.style.color = ''; }); $$('.upload-box input').forEach(i => i.value = '');
      location.hash = '#products';
    } catch (err) { alert('Could not publish: ' + err.message); }
    btn.disabled = false; btn.textContent = 'Submit product';
  };

  $('#stockBody').onclick = e => {
    const { act, id } = e.target.dataset; if (!act) return;
    if (act === 'del' && confirm('Delete this product for good?')) { db.ref('products/' + id).remove(); db.ref('images/' + id).remove(); }
    if (act === 'toggle') db.ref(`products/${id}/active`).transaction(a => a === false);
  };
  $('#ordersBody').onclick = e => { const { act, id } = e.target.dataset; if (act === 'ship') db.ref(`orders/${id}/status`).set('shipped'); };

  function start() {
    db.ref('products').on('value', s => {
      const rows = Object.entries(s.val() || {}).reverse();
      $('#stockBody').innerHTML = rows.length ? rows.map(([id, p]) => { const off = p.active === false; return `<tr>
        <td>${p.thumb ? `<img src="${p.thumb}" alt="" style="object-fit:cover">` : ''}${esc(p.name)}</td><td>${esc(p.sku)}</td><td>${naira(p.price)}</td><td>${p.qty}</td>
        <td><span class="status ${off ? 'off' : ''}">${off ? 'Hidden' : 'Live'}</span></td>
        <td><button class="btn btn-soft-green" data-act="toggle" data-id="${id}">${off ? 'Show' : 'Hide'}</button> <button class="btn btn-outline-dark" data-act="del" data-id="${id}">Delete</button></td></tr>`; }).join('')
        : '<tr><td class="empty" colspan="6">You have no products yet. Click Add product to upload your first one.</td></tr>';
      $('#liveCount').textContent = rows.filter(([, p]) => p.active !== false).length;
    });
    db.ref('orders').on('value', s => {
      const rows = Object.entries(s.val() || {}).reverse(); let rev = 0, sold = 0, pending = 0;
      $('#ordersBody').innerHTML = rows.length ? rows.map(([id, o]) => {
        const n = o.items.reduce((a, l) => a + l.qty, 0); rev += o.total; sold += n; if (o.status === 'paid') pending++;
        return `<tr><td>${esc(o.reference)}</td><td>${new Date(o.createdAt).toLocaleDateString()}</td>
        <td>${esc(o.items.map(l => l.name + ' x' + l.qty).join(', '))}<br><small>${esc(o.email)} | ${esc(o.phone)} | ${esc(o.address)}</small></td>
        <td>Paid</td><td>${naira(o.total)}</td><td>${n}</td>
        <td>${o.status === 'paid' ? `<button class="btn btn-primary" data-act="ship" data-id="${id}">Mark shipped</button>` : '<span class="status">Shipped</span>'}</td></tr>`; }).join('')
        : '<tr><td class="empty" colspan="7">No orders yet. New orders will show up here.</td></tr>';
      $('#revenue').textContent = naira(rev); $('#sold').textContent = sold;
      $('#pendingTitle').textContent = `Pending orders (${pending})`; $('#pendingTab').textContent = `Pending (${pending})`;
    });
  }
}