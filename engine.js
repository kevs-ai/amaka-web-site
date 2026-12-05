/* engine.js - shared by seller.html, index.html, product.html, cart.html */
firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database(), auth = firebase.auth();
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const naira = n => '₦' + Number(n || 0).toLocaleString();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getCart = () => { try { return JSON.parse(localStorage.getItem('cart')) || {}; } catch { return {}; } };
const badge = () => $$('.cart-badge').forEach(b => b.textContent = Object.values(getCart()).reduce((a, n) => a + n, 0));
const setCart = c => { localStorage.setItem('cart', JSON.stringify(c)); badge(); };
document.body.insertAdjacentHTML('afterbegin', '<svg xmlns="http://www.w3.org/2000/svg" style="display:none"><symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></symbol><symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.7-8 11-8 11z"/></symbol><symbol id="i-cart" viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L20 7H6"/></symbol><symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></symbol><symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></symbol><symbol id="i-shirt" viewBox="0 0 24 24"><path d="M8 3 3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"/></symbol><symbol id="i-sparkle" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17v4M17 19h4"/></symbol><symbol id="i-gem" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6M12 21 9 9M12 21l3-12"/></symbol><symbol id="i-bag" viewBox="0 0 24 24"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></symbol><symbol id="i-shoe" viewBox="0 0 24 24"><path d="M3 16c0-4 2-5 4-7l2 2h4l4 3c3 1 4 1 4 4v1H3z"/><path d="M3 19h18"/></symbol><symbol id="i-grid" viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></symbol><symbol id="i-truck" viewBox="0 0 24 24"><path d="M2 6h11v10H2zM13 10h5l3 3v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></symbol><symbol id="i-return" viewBox="0 0 24 24"><path d="M4 10h11a5 5 0 0 1 0 10H8"/><path d="m8 6-4 4 4 4"/></symbol><symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></symbol><symbol id="i-headset" viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/></symbol><symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></symbol><symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol></svg>');
badge();
const getWish = () => { try { return JSON.parse(localStorage.getItem('wish')) || {}; } catch { return {}; } };
document.addEventListener('click', e => { const b = e.target.closest('.wishlist-btn[data-id]'); if (!b) return; const w = getWish(); w[b.dataset.id] ? delete w[b.dataset.id] : w[b.dataset.id] = 1; localStorage.setItem('wish', JSON.stringify(w)); b.classList.toggle('on'); });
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

const card = (id, p) => `<article class="product-card">
      <div class="product-thumb"><a class="thumb-link" href="product.html?id=${id}">${p.thumb ? `<img src="${p.thumb}" alt="" ${IMG}>` : '<span class="img-placeholder">No photo</span>'}</a>
      ${p.qty <= 3 ? `<span class="stock-pill low">${p.qty} left</span>` : ''}<button class="wishlist-btn${getWish()[id] ? ' on' : ''}" data-id="${id}" type="button" aria-label="Save"><svg class="i"><use href="#i-heart"/></svg></button></div>
      <div class="product-info"><div class="product-title">${esc(p.name)}</div>
      <div class="pc-row"><span class="product-price">${naira(p.price)}</span><a class="round-cart" href="product.html?id=${id}" aria-label="View"><svg class="i"><use href="#i-cart"/></svg></a></div></div></article>`;

/* ---------- BUYER: product grid (index.html) ---------- */
const grid = $('#productGrid');
if (grid) {
  let all = {}, cat = '';
  document.addEventListener('click', e => { const t = e.target.closest('[data-cat]'); if (!t) return; cat = t.dataset.cat; $$('.cat-tile').forEach(x => x.classList.toggle('on', x.dataset.cat === cat && cat !== '')); $('#shopTitle').textContent = cat || 'Top picks for you'; draw(); });
  const draw = () => {
    const q = ($('.search-bar input')?.value || '').toLowerCase();
    const list = Object.entries(all).filter(([, p]) => p.active !== false && p.qty > 0 && (!cat || p.category === cat) &&
      [p.name, p.category, p.brand].join(' ').toLowerCase().includes(q)).reverse();
    grid.innerHTML = list.length ? list.map(([id, p]) => card(id, p)).join('')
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
    const hi = (p.highlights || '').split('\n').map(x => x.trim()).filter(Boolean);
    $('#pHigh').innerHTML = hi.map(x => `<li>${esc(x)}</li>`).join(''); $('#hiCard').hidden = !hi.length;
    $('#pCat').textContent = p.category || '-'; $('#pBrand').textContent = p.brand || '-';
    const day = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
    $('#pShip').textContent = `Estimated delivery: ${day(2)} to ${day(5)}`; $('#pSku').textContent = p.sku || ''; $('#pColor').textContent = p.color || '-';
    if (!imgs) {
      imgs = (await db.ref('images/' + pid).once('value')).val() || (p.thumb ? [p.thumb] : []);
      const show = i => $('.gallery-main').innerHTML = imgs[i] ? `<img src="${imgs[i]}" alt="" style="max-width:100%;max-height:100%">` : 'No photo';
      show(0);
      $('.gallery-thumbs').innerHTML = imgs.map((u, i) => `<img src="${u}" data-i="${i}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:4px;cursor:pointer">`).join('');
      $('.gallery-thumbs').onclick = e => e.target.dataset.i && show(+e.target.dataset.i);
      const everything = (await db.ref('products').once('value')).val() || {};
      const sim = Object.entries(everything).filter(([id, x]) => id !== pid && x.active !== false && x.qty > 0 && x.category === p.category).slice(0, 6);
      $('#similar').innerHTML = sim.map(([id, x]) => card(id, x)).join(''); $('#simCard').hidden = !sim.length;
    }
  });
  db.ref('reviews').on('value', s => {
    const all = Object.values(s.val() || {}), mine = all.filter(r => r.productId === pid);
    const avg = a => a.reduce((t, r) => t + (+r.rating || 0), 0) / a.length;
    const stars = v => '★'.repeat(Math.round(v)) + '☆'.repeat(5 - Math.round(v));
    $('#pRating').textContent = mine.length ? `${stars(avg(mine))} (${mine.length} rating${mine.length > 1 ? 's' : ''})` : 'No ratings yet';
    $('#sScore').textContent = all.length ? `Seller score: ${avg(all).toFixed(1)} / 5 from ${all.length} rating${all.length > 1 ? 's' : ''}` : 'No seller ratings yet';
    $('#pReviews').innerHTML = mine.length ? mine.reverse().map(r => `<div class="review"><b>${stars(+r.rating)}</b><small>${esc(r.name || 'Verified buyer')}</small><p>${esc(r.comment || '')}</p></div>`).join('') : '<p class="muted">No customer feedback yet.</p>';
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
  let started = false, ORD = [], PRODS = [], REV = [], days = 7;
  const setRow = (k, w, text, label) => { $('#v-' + k).textContent = text; $('#f-' + k).style.width = Math.min(100, w) + '%'; $('#t-' + k).textContent = label; };
  const grade = (v, t) => v <= t[0] ? 'Excellent' : v <= t[1] ? 'Good' : v <= t[2] ? 'Average' : 'Very bad';
  function paint() {
    const since = Date.now() - days * 864e5, kept = ORD.filter(o => o.status !== 'cancelled' && o.status !== 'returned' && o.createdAt >= since);
    $('#revenue').textContent = naira(kept.reduce((a, o) => a + o.total, 0));
    $('#sold').textContent = kept.reduce((a, o) => a + o.items.reduce((x, l) => x + l.qty, 0), 0);
    $('#liveCount').textContent = PRODS.filter(p => p.active !== false).length;
    $('#outTitle').textContent = `Out of stock (${PRODS.filter(p => p.qty < 1).length})`;
    const n = ORD.length;
    [['cancel', 'cancelled'], ['return', 'returned']].forEach(([k, st]) => {
      if (!n) return setRow(k, 0, '—', 'No orders yet');
      const r = ORD.filter(o => o.status === st).length / n * 100; setRow(k, r, r.toFixed(1) + '%', grade(r, [2, 5, 10]));
    });
    const avg = REV.length ? REV.reduce((a, r) => a + (+r.rating || 0), 0) / REV.length : null;
    $('#scoreNum').textContent = avg === null ? '—' : avg.toFixed(2);
    $('#scoreCount').textContent = avg === null ? ' No ratings yet' : ` from ${REV.length} rating${REV.length > 1 ? 's' : ''}`;
    avg === null ? setRow('rating', 0, '—', 'No ratings yet') : setRow('rating', avg / 5 * 100, avg.toFixed(2), avg >= 4.5 ? 'Excellent' : avg >= 4 ? 'Good' : avg >= 3 ? 'Average' : 'Poor');
  }
  $$('.range').forEach(b => b.onclick = () => { days = +b.dataset.days; $$('.range').forEach(x => x.classList.toggle('active', x === b)); paint(); });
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
    db.ref('reviews').on('value', s => { REV = Object.values(s.val() || {}); paint(); });
    db.ref('products').on('value', s => {
      const rows = Object.entries(s.val() || {}).reverse();
      $('#stockBody').innerHTML = rows.length ? rows.map(([id, p]) => { const off = p.active === false; return `<tr>
        <td>${p.thumb ? `<img src="${p.thumb}" alt="" style="object-fit:cover">` : ''}${esc(p.name)}</td><td>${esc(p.sku)}</td><td>${naira(p.price)}</td><td>${p.qty}</td>
        <td><span class="status ${off ? 'off' : ''}">${off ? 'Hidden' : 'Live'}</span></td>
        <td><button class="btn btn-soft-green" data-act="toggle" data-id="${id}">${off ? 'Show' : 'Hide'}</button> <button class="btn btn-outline-dark" data-act="del" data-id="${id}">Delete</button></td></tr>`; }).join('')
        : '<tr><td class="empty" colspan="6">You have no products yet. Click Add product to upload your first one.</td></tr>';
      PRODS = rows.map(([, p]) => p); paint();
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
      ORD = rows.map(([, o]) => o); paint();
      $('#pendingTitle').textContent = `Pending orders (${pending})`; $('#pendingTab').textContent = `Pending (${pending})`;
    });
  }
}