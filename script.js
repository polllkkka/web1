(() => {
  const STORE_KEY = 'shopcart';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const on = (el, ev, fn) => el && el.addEventListener(ev, fn);

  const cartToggleBtn = $('#cart-button');
  const badge = $('#cart-count-badge');
  const modalCart = $('#cart-modal');
  const closeCartTop = $('#close-cart');
  const closeCartFooter = $('#close-cart-footer');
  const listEl = $('#cart-items');
  const totalEl = $('#cart-total');

  const checkoutButton = $('#checkout');
  const modalOrder = $('#order-modal');
  const closeOrder = $('#close-order');
  const formOrder = $('#checkout-form');
  const cancelOrder = $('#cancel-order');

  const modalCenter = $('#center-modal');
  const closeCenter = $('#close-center');

  const toastEl = $('#toast');

  const readStorage = () => {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    } catch (err) {
      return [];
    }
  };

  const writeStorage = data => {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  };

  const escape = str => {
    const m = { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;' };
    return String(str).replace(/[&<>"']/g, ch => m[ch]);
  };

  const show = el => el && el.classList.remove('hidden');
  const hide = el => el && el.classList.add('hidden');

  const notify = (txt, ms = 1800) => {
    toastEl.textContent = txt;
    toastEl.classList.remove('hidden');
    if (notify._t) clearTimeout(notify._t);
    notify._t = setTimeout(() => toastEl.classList.add('hidden'), ms);
  };

  const updateBadgeAndSum = items => {
    const count = items.reduce((a, b) => a + b.qty, 0);
    badge.textContent = count;
    const sum = items.reduce((a, b) => a + b.qty * b.price, 0);
    totalEl.textContent = sum.toLocaleString();
  };

  const renderControlsOnCard = id => {
    const items = readStorage();
    const card = document.querySelector(`.add-cart[data-id="${id}"]`)?.closest('.product-card');
    if (!card) return;
    const btn = card.querySelector('.add-cart');
    const prev = card.querySelector('.qty-controls');
    if (prev) prev.remove();
    const found = items.find(x => x.id === id);
    if (found && found.qty > 0) {
      btn.style.display = 'none';
      const c = document.createElement('div');
      c.className = 'qty-controls';
      const span = document.createElement('span');
      span.className = 'qty';
      span.textContent = found.qty;
      const dec = document.createElement('button');
      dec.className = 'minus';
      dec.setAttribute('aria-label','уменьшить');
      dec.textContent = '-';
      const inc = document.createElement('button');
      inc.className = 'plus';
      inc.setAttribute('aria-label','увеличить');
      inc.textContent = '+';
      c.appendChild(dec);
      c.appendChild(span);
      c.appendChild(inc);
      card.appendChild(c);

      dec.addEventListener('click', () => {
        const cur = readStorage();
        const t = cur.find(i => i.id === id);
        if (!t) return;
        if (t.qty > 1) {
          t.qty -= 1;
          writeStorage(cur);
          span.textContent = t.qty;
          renderCart();
        } else {
          const ix = cur.findIndex(i => i.id === id);
          if (ix > -1) cur.splice(ix,1);
          writeStorage(cur);
          renderCart();
          renderControlsOnCard(id);
        }
      });

      inc.addEventListener('click', () => {
        const cur = readStorage();
        const t = cur.find(i => i.id === id);
        if (!t) return;
        t.qty += 1;
        writeStorage(cur);
        span.textContent = t.qty;
        renderCart();
      });
    } else {
      btn.style.display = 'block';
    }
  };

  const renderCart = () => {
    const items = readStorage();
    listEl.innerHTML = '';
    let total = 0;
    items.forEach(it => {
      total += it.price * it.qty;
      const li = document.createElement('li');
      li.innerHTML = `<div class="meta"><strong>${escape(it.name)}</strong></div><div class="controls"><button class="minus" data-id="${it.id}" aria-label="уменьшить">-</button><span class="qty">${it.qty}</span><button class="plus" data-id="${it.id}" aria-label="увеличить">+</button><div style="width:8px"></div><div>${(it.price * it.qty).toLocaleString()} ₽</div><button class="remove" data-id="${it.id}" aria-label="удалить">×</button></div>`;
      listEl.appendChild(li);
    });
    updateBadgeAndSum(items);
    $$('.product-card').forEach(card => {
      const id = card.querySelector('.add-cart')?.dataset.id;
      if (id) renderControlsOnCard(id);
    });
    totalEl.textContent = total.toLocaleString();
  };

  on(cartToggleBtn, 'click', () => {
    if (modalCart.classList.contains('hidden')) {
      renderCart();
      show(modalCart);
      closeCartTop.focus();
    } else {
      hide(modalCart);
    }
  });

  on(closeCartTop, 'click', () => hide(modalCart));
  if (closeCartFooter) on(closeCartFooter, 'click', () => hide(modalCart));
  modalCart.querySelectorAll('.modal-backdrop').forEach(b => on(b, 'click', () => hide(modalCart)));

  $$('.add-cart').forEach(b => {
    on(b, 'click', () => {
      const id = b.dataset.id;
      const price = Number(b.dataset.price) || 0;
      const name = b.closest('.product-card').querySelector('h3').textContent.trim();
      const arr = readStorage();
      const ex = arr.find(x => x.id === id);
      if (ex) ex.qty += 1;
      else arr.push({ id, name, price, qty: 1 });
      writeStorage(arr);
      renderCart();
      notify('Товар добавлен в корзину');
    });
  });

  on(listEl, 'click', e => {
    const id = e.target.dataset.id;
    if (!id) return;
    let arr = readStorage();
    if (e.target.classList.contains('remove')) {
      arr = arr.filter(x => x.id !== id);
    } else if (e.target.classList.contains('plus')) {
      const t = arr.find(x => x.id === id);
      if (t) t.qty += 1;
    } else if (e.target.classList.contains('minus')) {
      const t = arr.find(x => x.id === id);
      if (t) {
        t.qty -= 1;
        if (t.qty <= 0) arr = arr.filter(x => x.id !== id);
      }
    }
    writeStorage(arr);
    renderCart();
  });

  on(checkoutButton, 'click', () => {
    const arr = readStorage();
    if (!arr.length) {
      notify('Корзина пуста');
      return;
    }
    show(modalOrder);
    setTimeout(() => formOrder.querySelector('input[name="firstName"]').focus(), 60);
  });

  on(closeOrder, 'click', () => hide(modalOrder));
  on(cancelOrder, 'click', () => hide(modalOrder));
  modalOrder.querySelectorAll('.modal-backdrop').forEach(b => on(b, 'click', () => hide(modalOrder)));

  const openCenter = () => {
    show(modalCenter);
    cartToggleBtn.style.display = 'none';
    closeCenter.focus();
  };
  const closeCenterFn = () => {
    hide(modalCenter);
    cartToggleBtn.style.display = 'flex';
  };

  on(formOrder, 'submit', ev => {
    ev.preventDefault();
    writeStorage([]);
    renderCart();
    hide(modalOrder);
    hide(modalCart);
    openCenter();
  });

  on(closeCenter, 'click', () => closeCenterFn());
  modalCenter.querySelectorAll('.modal-backdrop').forEach(b => on(b, 'click', () => closeCenterFn()));

  on(document, 'keydown', e => {
    if (e.key === 'Escape') {
      hide(modalOrder);
      hide(modalCart);
      closeCenterFn();
    }
  });

  const phone = document.querySelector('input[name="phone"]');
  const phoneErr = $('#phone-error');

  if (phone) {
    on(phone, 'input', () => {
      let v = phone.value.replace(/[^\d+]/g, '');
      if (v.startsWith('+')) v = '+' + v.slice(1).replace(/\+/g, '');
      else v = v.replace(/\+/g, '');
      let digits = v.replace(/\D/g, '');
      if (digits.length > 15) digits = digits.slice(0,15);
      phone.value = v.startsWith('+') ? '+' + digits : digits;
      if (digits.length > 0 && digits.length < 10) phoneErr.textContent = 'Введите не менее 10 цифр';
      else phoneErr.textContent = '';
    });
  }

  renderCart();
})();
