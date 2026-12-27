/* AV — Aesthetic Ventures Client Application */
(function () {
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

  async function apiFetch(url, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (options.method && !['GET', 'HEAD'].includes(options.method.toUpperCase())) {
      headers['x-csrf-token'] = csrfToken;
    }
    const res = await fetch(url, { ...options, headers, credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }
  window.AVApiFetch = apiFetch;

  function showToast(message, type = 'success') {
    const container = document.getElementById('av-toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    const bg = type === 'error' ? 'bg-red-600' : 'bg-midnight';
    toast.className = `av-toast pointer-events-auto ${bg} text-white px-4 py-3 rounded-xl shadow-xl text-xs sm:text-sm font-medium flex items-center gap-2 border border-white/10`;
    toast.innerHTML = `<span class="w-2 h-2 rounded-full ${type === 'error' ? 'bg-white' : 'bg-electric-orange'}"></span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
  window.AVToast = showToast;

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Mobile Menu
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
  }

  // Scroll Reveal
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    revealEls.forEach((el) => obs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('revealed'));
  }

  // Cart Drawer & Badge
  const drawerBackdrop = document.getElementById('cart-drawer-backdrop');
  const drawerBtn = document.getElementById('cart-drawer-btn');
  const closeDrawerBtn = document.getElementById('close-cart-drawer');
  const headerCount = document.getElementById('header-cart-count');

  function updateCartUI(cart) {
    if (headerCount) {
      headerCount.textContent = cart.itemCount || 0;
      headerCount.classList.remove('cart-pop');
      void headerCount.offsetWidth;
      headerCount.classList.add('cart-pop');
    }
    const drawerItems = document.getElementById('cart-drawer-items');
    const drawerSubtotal = document.getElementById('cart-drawer-subtotal');
    if (drawerSubtotal) drawerSubtotal.textContent = `$${Number(cart.subtotal || 0).toFixed(2)}`;
    if (drawerItems) {
      if (!cart.items || !cart.items.length) {
        drawerItems.innerHTML = '<div class="text-center py-12 text-sm text-gray-500">Your cart is empty.<br><a href="/shop" class="inline-block mt-3 text-electric-orange font-semibold underline">Browse Products</a></div>';
      } else {
        drawerItems.innerHTML = cart.items.map((item) => `
          <div class="flex gap-3 items-center border-b border-gray-100 pb-3">
            <div class="w-16 h-16 rounded-xl bg-soft-gray flex items-center justify-center overflow-hidden p-1 shrink-0">
              <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}"
                onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
                class="w-full h-full object-contain object-center">
            </div>
            <div class="flex-1 min-w-0">
              <a href="/product/${escapeHtml(item.slug)}" class="text-sm font-semibold text-midnight hover:text-electric-orange line-clamp-1">${escapeHtml(item.name)}</a>
              <p class="text-xs text-gray-500">$${Number(item.unit_price).toFixed(2)} &times; ${item.quantity}</p>
              <div class="flex items-center gap-2 mt-1.5">
                <button type="button" class="px-2 py-0.5 rounded bg-soft-gray text-xs font-bold" onclick="window.AVUpdateCart(${item.product_id}, ${item.quantity - 1})">-</button>
                <span class="text-xs font-semibold">${item.quantity}</span>
                <button type="button" class="px-2 py-0.5 rounded bg-soft-gray text-xs font-bold" onclick="window.AVUpdateCart(${item.product_id}, ${item.quantity + 1})">+</button>
                <button type="button" class="ml-auto text-xs text-red-500 hover:underline" onclick="window.AVRemoveCart(${item.product_id})">Remove</button>
              </div>
            </div>
          </div>
        `).join('');
      }
    }
    if (document.getElementById('cart-page-container')) renderCartPage(cart);
    if (document.getElementById('checkout-items-summary')) renderCheckoutSummary(cart);
  }

  async function refreshCart() {
    try {
      const cart = await apiFetch('/api/cart');
      updateCartUI(cart);
    } catch (_) {}
  }

  window.AVAddToCart = async (productId, quantity = 1) => {
    try {
      const res = await apiFetch('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, quantity })
      });
      updateCartUI(res);
      showToast(res.message || 'Added to cart');
      if (drawerBackdrop) drawerBackdrop.classList.remove('hidden');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  window.AVUpdateCart = async (productId, quantity) => {
    try {
      const res = await apiFetch(`/api/cart/items/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity })
      });
      updateCartUI(res);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  window.AVRemoveCart = async (productId) => {
    try {
      const res = await apiFetch(`/api/cart/items/${productId}`, { method: 'DELETE' });
      updateCartUI(res);
      showToast('Item removed from cart');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (drawerBtn && drawerBackdrop) {
    drawerBtn.addEventListener('click', () => {
      drawerBackdrop.classList.remove('hidden');
      refreshCart();
    });
  }
  if (closeDrawerBtn && drawerBackdrop) {
    closeDrawerBtn.addEventListener('click', () => drawerBackdrop.classList.add('hidden'));
    drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === drawerBackdrop) drawerBackdrop.classList.add('hidden');
    });
  }

  // Global delegated clicks (Add to Cart, Wishlist, Quick View)
  document.addEventListener('click', async (e) => {
    const cartBtn = e.target.closest('[data-add-cart]');
    if (cartBtn) {
      window.AVAddToCart(Number(cartBtn.getAttribute('data-add-cart')), 1);
      return;
    }

    const wlBtn = e.target.closest('[data-wishlist-id]');
    if (wlBtn) {
      const pid = Number(wlBtn.getAttribute('data-wishlist-id'));
      try {
        const res = await apiFetch(`/api/wishlist/${pid}`, { method: 'POST' });
        showToast(res.message);
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    const qvBtn = e.target.closest('[data-quick-view]');
    if (qvBtn) {
      openQuickView(qvBtn.getAttribute('data-quick-view'));
    }
  });

  // Detail Add to Cart
  const detailAddBtn = document.getElementById('detail-add-cart');
  if (detailAddBtn) {
    detailAddBtn.addEventListener('click', () => {
      const qty = Number(document.getElementById('detail-qty')?.value || 1);
      window.AVAddToCart(Number(detailAddBtn.getAttribute('data-product-id')), qty);
    });
  }

  // Quick View Modal
  const qvModal = document.getElementById('quick-view-modal');
  const qvBody = document.getElementById('quick-view-body');
  const closeQv = document.getElementById('close-quick-view');
  async function openQuickView(slug) {
    if (!qvModal || !qvBody) return;
    qvBody.innerHTML = '<div class="col-span-2 p-12 text-center text-sm text-gray-500">Loading product...</div>';
    qvModal.classList.remove('hidden');
    try {
      const { product } = await apiFetch(`/api/products/${encodeURIComponent(slug)}`);
      const price = product.discount_price !== null ? product.discount_price : product.price;
      qvBody.innerHTML = `
        <div class="bg-soft-gray aspect-square flex items-center justify-center overflow-hidden p-4">
          <img src="${escapeHtml(product.primary_image)}" alt="${escapeHtml(product.name)}"
            onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
            class="w-full h-64 max-h-full object-contain object-center">
        </div>
        <div class="p-6 flex flex-col justify-between space-y-4">
          <div>
            <span class="text-[11px] font-bold uppercase text-electric-orange">${escapeHtml(product.category_name)}</span>
            <h3 class="font-display font-bold text-xl mt-1">${escapeHtml(product.name)}</h3>
            <p class="font-display font-bold text-2xl mt-2">$${Number(price).toFixed(2)}</p>
            <p class="text-sm text-gray-600 mt-3 line-clamp-4">${escapeHtml(product.description)}</p>
          </div>
          <div class="flex gap-3">
            <button type="button" onclick="window.AVAddToCart(${product.id}, 1); document.getElementById('quick-view-modal').classList.add('hidden');"
              class="flex-1 py-2.5 rounded-xl bg-electric-orange text-white text-sm font-semibold hover:bg-electric-orange-hover">Add to Cart</button>
            <a href="/product/${escapeHtml(product.slug)}" class="py-2.5 px-4 rounded-xl border border-gray-300 text-sm font-semibold hover:border-midnight">Details</a>
          </div>
        </div>
      `;
    } catch (err) {
      qvBody.innerHTML = `<div class="col-span-2 p-8 text-center text-red-600 text-sm">${escapeHtml(err.message)}</div>`;
    }
  }
  if (closeQv && qvModal) {
    closeQv.addEventListener('click', () => qvModal.classList.add('hidden'));
    qvModal.addEventListener('click', (e) => { if (e.target === qvModal) qvModal.classList.add('hidden'); });
  }

  // Cart Page Renderer
  function renderCartPage(cart) {
    const el = document.getElementById('cart-page-container');
    if (!el) return;
    if (!cart.items.length) {
      el.innerHTML = '<div class="p-12 bg-soft-gray rounded-2xl text-center"><p class="font-display font-semibold text-lg mb-4">Your shopping cart is empty.</p><a href="/shop" class="inline-block px-6 py-3 rounded-full bg-midnight text-white text-sm font-semibold">Start Shopping</a></div>';
      return;
    }
    el.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        ${cart.items.map((item) => `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 border-b border-gray-100">
            <div class="flex items-center gap-4">
              <div class="w-20 h-20 rounded-xl bg-soft-gray flex items-center justify-center overflow-hidden p-1.5 shrink-0">
                <img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}"
                  onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
                  class="w-full h-full object-contain object-center">
              </div>
              <div>
                <a href="/product/${escapeHtml(item.slug)}" class="font-display font-semibold text-base hover:text-electric-orange">${escapeHtml(item.name)}</a>
                <p class="text-xs text-gray-500 mt-0.5">$${Number(item.unit_price).toFixed(2)} each</p>
              </div>
            </div>
            <div class="flex items-center gap-4">
              <div class="flex items-center border border-gray-300 rounded-lg">
                <button type="button" class="px-3 py-1 font-bold" onclick="window.AVUpdateCart(${item.product_id}, ${item.quantity - 1})">-</button>
                <span class="px-3 text-sm font-semibold">${item.quantity}</span>
                <button type="button" class="px-3 py-1 font-bold" onclick="window.AVUpdateCart(${item.product_id}, ${item.quantity + 1})">+</button>
              </div>
              <span class="font-display font-bold w-20 text-right">$${Number(item.line_total).toFixed(2)}</span>
              <button type="button" class="text-xs text-red-500 hover:underline" onclick="window.AVRemoveCart(${item.product_id})">Remove</button>
            </div>
          </div>
        `).join('')}
      </div>
      <div class="flex flex-col sm:flex-row items-center justify-between gap-4 p-6 bg-soft-gray rounded-2xl">
        <div>
          <p class="text-sm text-gray-600">Subtotal (${cart.itemCount} items)</p>
          <p class="font-display font-bold text-2xl">$${Number(cart.subtotal).toFixed(2)}</p>
        </div>
        <a href="/checkout" class="px-8 py-3.5 rounded-full bg-electric-orange hover:bg-electric-orange-hover text-white font-semibold text-sm transition-colors">Proceed to Checkout &rarr;</a>
      </div>
    `;
  }

  // Checkout Page Logic
  let activeCoupon = null;
  function renderCheckoutSummary(cart) {
    const itemsEl = document.getElementById('checkout-items-summary');
    const totalsEl = document.getElementById('checkout-totals');
    if (!itemsEl || !totalsEl) return;
    if (!cart.items.length) {
      itemsEl.innerHTML = '<p class="text-gray-500">Your cart is empty. <a href="/shop" class="text-electric-orange underline">Shop now</a></p>';
      totalsEl.innerHTML = '';
      return;
    }
    itemsEl.innerHTML = cart.items.map((i) => `
      <div class="flex justify-between gap-2">
        <span class="text-gray-700">${escapeHtml(i.name)} &times; ${i.quantity}</span>
        <span class="font-semibold">$${Number(i.line_total).toFixed(2)}</span>
      </div>
    `).join('');

    const discount = activeCoupon ? activeCoupon.discount_amount : 0;
    const afterDiscount = Math.max(0, cart.subtotal - discount);
    const shipping = afterDiscount >= 100 ? 0 : 9.99;
    const tax = Number((afterDiscount * 0.08).toFixed(2));
    const total = Number((afterDiscount + shipping + tax).toFixed(2));

    totalsEl.innerHTML = `
      <div class="flex justify-between"><span>Subtotal</span><span>$${cart.subtotal.toFixed(2)}</span></div>
      ${discount > 0 ? `<div class="flex justify-between text-green-700"><span>Discount (${escapeHtml(activeCoupon.code)})</span><span>-$${discount.toFixed(2)}</span></div>` : ''}
      <div class="flex justify-between"><span>Shipping</span><span>${shipping === 0 ? 'Free' : '$' + shipping.toFixed(2)}</span></div>
      <div class="flex justify-between"><span>Estimated Tax (8%)</span><span>$${tax.toFixed(2)}</span></div>
      <div class="flex justify-between font-display font-bold text-lg pt-2 border-t border-gray-300"><span>Total</span><span>$${total.toFixed(2)}</span></div>
    `;
  }

  const applyCouponBtn = document.getElementById('apply-coupon-btn');
  if (applyCouponBtn) {
    applyCouponBtn.addEventListener('click', async () => {
      const code = document.getElementById('coupon-input')?.value.trim();
      try {
        const cart = await apiFetch('/api/cart');
        const res = await apiFetch('/api/coupons/validate', {
          method: 'POST',
          body: JSON.stringify({ code, subtotal: cart.subtotal })
        });
        activeCoupon = res;
        document.getElementById('checkout-coupon-hidden').value = res.code;
        renderCheckoutSummary(cart);
        showToast(res.message);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  const checkoutForm = document.getElementById('checkout-form');
  if (checkoutForm) {
    checkoutForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(checkoutForm).entries());
      try {
        const res = await apiFetch('/api/orders/checkout', { method: 'POST', body: JSON.stringify(body) });
        refreshCart();
        document.getElementById('checkout-wrapper').innerHTML = `
          <div class="lg:col-span-12 max-w-2xl mx-auto bg-white p-8 sm:p-10 rounded-3xl border border-gray-200 text-center space-y-4">
            <div class="w-14 h-14 rounded-full bg-green-100 text-green-700 flex items-center justify-center mx-auto text-2xl font-bold">&#10003;</div>
            <h2 class="font-display font-bold text-2xl">Demo Order Confirmed!</h2>
            <p class="text-sm text-gray-600">${escapeHtml(res.message)}</p>
            <div class="bg-soft-gray p-4 rounded-2xl text-sm space-y-1">
              <p>Order Number: <strong class="text-midnight">${escapeHtml(res.order.order_number)}</strong></p>
              <p>Tracking ID: <strong>${escapeHtml(res.order.tracking_number)}</strong></p>
              <p>Total Paid (Demo): <strong>$${Number(res.order.total_amount).toFixed(2)}</strong></p>
            </div>
            <div class="flex justify-center gap-3 pt-2">
              <a href="/track-order?order=${encodeURIComponent(res.order.order_number)}" class="px-6 py-2.5 rounded-full bg-electric-orange text-white text-sm font-semibold">Track Order</a>
              <a href="/shop" class="px-6 py-2.5 rounded-full border border-gray-300 text-sm font-semibold">Continue Shopping</a>
            </div>
          </div>
        `;
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // Wishlist Page
  const wlContainer = document.getElementById('wishlist-page-container');
  if (wlContainer && window.__AV_CONFIG__?.user) {
    (async () => {
      try {
        const { items } = await apiFetch('/api/wishlist');
        if (!items.length) {
          wlContainer.innerHTML = '<div class="col-span-full p-10 bg-soft-gray rounded-2xl text-center text-sm text-gray-600">Your wishlist is empty. <a href="/shop" class="text-electric-orange font-semibold underline">Explore products</a></div>';
          return;
        }
        wlContainer.innerHTML = items.map((p) => {
          const price = p.discount_price !== null ? p.discount_price : p.price;
          return `
            <div class="bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col">
              <a href="/product/${escapeHtml(p.slug)}" class="aspect-square bg-soft-gray flex items-center justify-center overflow-hidden p-4">
                <img src="${escapeHtml(p.image_url || '/assets/images/product-fallback.svg')}" alt="${escapeHtml(p.name)}" loading="lazy"
                  onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
                  class="w-full h-64 max-h-full object-contain object-center">
              </a>
              <div class="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 class="font-display font-semibold text-sm"><a href="/product/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a></h3>
                  <p class="font-bold text-base mt-1">$${Number(price).toFixed(2)}</p>
                </div>
                <div class="flex gap-2">
                  <button type="button" onclick="window.AVAddToCart(${p.id}, 1)" class="flex-1 py-2 rounded-lg bg-midnight text-white text-xs font-semibold">Add to Cart</button>
                  <button type="button" data-remove-wl="${p.id}" class="px-3 py-2 rounded-lg border border-gray-300 text-xs text-red-500">Remove</button>
                </div>
              </div>
            </div>
          `;
        }).join('');
        wlContainer.querySelectorAll('[data-remove-wl]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await apiFetch(`/api/wishlist/${btn.getAttribute('data-remove-wl')}`, { method: 'DELETE' });
            showToast('Removed from wishlist');
            location.reload();
          });
        });
      } catch (_) {}
    })();
  }

  // My Orders Page
  const myOrdersEl = document.getElementById('my-orders-container');
  if (myOrdersEl) {
    (async () => {
      try {
        const { orders } = await apiFetch('/api/orders');
        if (!orders.length) {
          myOrdersEl.innerHTML = '<div class="p-8 bg-soft-gray rounded-2xl text-center text-sm">You have not placed any orders yet.</div>';
          return;
        }
        myOrdersEl.innerHTML = orders.map((o) => `
          <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="font-display font-bold text-base">${escapeHtml(o.order_number)}</span>
                <span class="text-xs text-gray-500 ml-2">${new Date(o.created_at).toLocaleDateString()}</span>
              </div>
              <span class="px-3 py-1 rounded-full text-xs font-bold uppercase bg-soft-gray text-midnight">${escapeHtml(o.order_status)}</span>
            </div>
            <div class="text-sm text-gray-600 space-y-1">
              ${o.items.map((i) => `<p>${escapeHtml(i.product_name)} &times; ${i.quantity} &mdash; $${Number(i.line_total).toFixed(2)}</p>`).join('')}
            </div>
            <div class="flex items-center justify-between pt-3 border-t border-gray-100 text-sm">
              <span>Tracking: <strong>${escapeHtml(o.tracking_number || 'Pending')}</strong></span>
              <span class="font-display font-bold">Total: $${Number(o.total_amount).toFixed(2)}</span>
            </div>
          </div>
        `).join('');
      } catch (err) {
        myOrdersEl.innerHTML = `<p class="text-red-600 text-sm">${escapeHtml(err.message)}</p>`;
      }
    })();
  }

  // Order Tracking Form
  const trackForm = document.getElementById('track-order-form');
  const trackResult = document.getElementById('track-order-result');
  async function runTrack(num) {
    if (!num || !trackResult) return;
    trackResult.innerHTML = '<div class="skeleton h-32 rounded-2xl"></div>';
    try {
      const { order } = await apiFetch(`/api/orders/track/${encodeURIComponent(num)}`);
      trackResult.innerHTML = `
        <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-xs text-gray-500">Order Number</p>
              <h2 class="font-display font-bold text-xl">${escapeHtml(order.order_number)}</h2>
            </div>
            <span class="px-3 py-1 rounded-full bg-electric-orange text-white text-xs font-bold uppercase">${escapeHtml(order.order_status)}</span>
          </div>
          <p class="text-sm text-gray-600">Tracking Number: <strong>${escapeHtml(order.tracking_number || 'Assigning')}</strong> &bull; Destination: ${escapeHtml(order.city)}, ${escapeHtml(order.country)}</p>
          <div class="border-t border-gray-100 pt-3 space-y-1 text-sm">
            ${order.items.map((i) => `<div class="flex justify-between"><span>${escapeHtml(i.product_name)} &times; ${i.quantity}</span><span>$${Number(i.line_total).toFixed(2)}</span></div>`).join('')}
          </div>
          <div class="border-t border-gray-200 pt-3 flex justify-between font-display font-bold">
            <span>Total (${escapeHtml(order.payment_status)})</span>
            <span>$${Number(order.total_amount).toFixed(2)}</span>
          </div>
        </div>
      `;
    } catch (err) {
      trackResult.innerHTML = `<div class="p-4 rounded-xl bg-red-50 text-red-700 text-sm">${escapeHtml(err.message)}</div>`;
    }
  }
  if (trackForm) {
    trackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runTrack(trackForm.order_number.value.trim());
    });
    if (trackForm.order_number.value.trim()) runTrack(trackForm.order_number.value.trim());
  }

  // Auth & Profile Forms
  function bindJsonForm(id, url, method, onSuccess) {
    const form = document.getElementById(id);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(form).entries());
      try {
        const res = await apiFetch(url, { method, body: JSON.stringify(body) });
        showToast(res.message || 'Success');
        if (onSuccess) onSuccess(res, form);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  bindJsonForm('login-form', '/api/auth/login', 'POST', (res) => {
    const next = new URLSearchParams(location.search).get('next');
    location.href = next || (res.user?.role === 'admin' ? '/admin' : '/account');
  });
  bindJsonForm('register-form', '/api/auth/register', 'POST', () => {
    location.href = '/account';
  });
  bindJsonForm('profile-form', '/api/auth/profile', 'PUT');
  bindJsonForm('password-form', '/api/auth/password', 'PUT', (_res, form) => form.reset());
  bindJsonForm('newsletter-form', '/api/newsletter', 'POST', (_res, form) => form.reset());
  bindJsonForm('contact-form', '/api/contact', 'POST', (_res, form) => form.reset());
  bindJsonForm('gdpr-request-form', '/api/privacy/request', 'POST', (_res, form) => form.reset());

  const reviewForm = document.getElementById('product-review-form');
  if (reviewForm) {
    const pid = reviewForm.getAttribute('data-product-id');
    bindJsonForm('product-review-form', `/api/products/${pid}/reviews`, 'POST', () => location.reload());
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      location.href = '/';
    });
  }

  // Cookie Consent Manager (Respects non-essential cookie blocking before consent)
  const banner = document.getElementById('cookie-banner');
  const modal = document.getElementById('cookie-modal');
  function getConsentCookie() {
    const match = document.cookie.match(/(?:^|;\s*)av_cookie_prefs=([^;]+)/);
    if (!match) return null;
    try { return JSON.parse(decodeURIComponent(match[1])); } catch (_) { return null; }
  }
  function loadAnalyticsIfConsented(prefs) {
    const gaId = window.__AV_CONFIG__?.ga4Id;
    if (prefs?.analytics && gaId && !document.getElementById('av-ga4-script')) {
      const s = document.createElement('script');
      s.id = 'av-ga4-script';
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', gaId);
    }
  }
  async function saveConsent(analytics, marketing) {
    try {
      const res = await apiFetch('/api/privacy/consent', {
        method: 'POST',
        body: JSON.stringify({ analytics, marketing })
      });
      if (banner) banner.classList.add('hidden');
      if (modal) modal.classList.add('hidden');
      loadAnalyticsIfConsented(res.preferences);
      showToast('Privacy preferences saved.');
    } catch (_) {}
  }
  window.AVCookie = {
    openModal() {
      const prefs = getConsentCookie();
      const a = document.getElementById('consent-analytics');
      const m = document.getElementById('consent-marketing');
      if (a) a.checked = Boolean(prefs?.analytics);
      if (m) m.checked = Boolean(prefs?.marketing);
      if (modal) modal.classList.remove('hidden');
    }
  };
  const existingPrefs = getConsentCookie();
  if (!existingPrefs && banner) banner.classList.remove('hidden');
  else if (existingPrefs) loadAnalyticsIfConsented(existingPrefs);

  document.getElementById('cookie-accept-all')?.addEventListener('click', () => saveConsent(true, true));
  document.getElementById('cookie-reject-nonessential')?.addEventListener('click', () => saveConsent(false, false));
  document.getElementById('cookie-customize-btn')?.addEventListener('click', () => window.AVCookie.openModal());
  document.getElementById('cookie-modal-close')?.addEventListener('click', () => modal?.classList.add('hidden'));
  document.getElementById('cookie-save-prefs')?.addEventListener('click', () => {
    const a = Boolean(document.getElementById('consent-analytics')?.checked);
    const m = Boolean(document.getElementById('consent-marketing')?.checked);
    saveConsent(a, m);
  });

  // Initial cart load
  refreshCart();
})();
