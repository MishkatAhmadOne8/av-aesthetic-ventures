/* AV — Aesthetic Ventures Admin Dashboard */
(function () {
  const container = document.getElementById('admin-content');
  if (!container) return;

  const api = window.AVApiFetch;
  const toast = window.AVToast;
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const tabs = document.querySelectorAll('.admin-tab');
  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabs.forEach((b) => b.classList.remove('bg-electric-orange', 'text-white', 'font-semibold'));
      btn.classList.add('bg-electric-orange', 'text-white', 'font-semibold');
      loadTab(btn.getAttribute('data-tab'));
    });
  });

  async function loadTab(tab) {
    container.innerHTML = '<div class="skeleton h-40 rounded-2xl"></div>';
    try {
      if (tab === 'overview') await renderOverview();
      else if (tab === 'products') await renderProducts();
      else if (tab === 'categories') await renderCategories();
      else if (tab === 'orders') await renderOrders();
      else if (tab === 'customers') await renderCustomers();
      else if (tab === 'reviews') await renderReviews();
      else if (tab === 'coupons') await renderCoupons();
      else if (tab === 'blogs') await renderBlogs();
      else if (tab === 'seo') await renderSeo();
      else if (tab === 'privacy') await renderPrivacy();
    } catch (err) {
      container.innerHTML = `<div class="p-6 rounded-2xl bg-red-50 text-red-700 text-sm">${esc(err.message)}</div>`;
    }
  }

  async function renderOverview() {
    const data = await api('/api/admin/analytics');
    const s = data.summary;
    const maxRev = Math.max(1, ...data.revenueSeries.map((r) => r.revenue));

    container.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div class="p-5 rounded-2xl bg-white border border-gray-200"><p class="text-xs text-gray-500 uppercase font-semibold">Total Revenue</p><p class="font-display font-bold text-2xl mt-1">$${Number(s.totalRevenue).toFixed(2)}</p></div>
        <div class="p-5 rounded-2xl bg-white border border-gray-200"><p class="text-xs text-gray-500 uppercase font-semibold">Total Orders</p><p class="font-display font-bold text-2xl mt-1">${s.totalOrders}</p></div>
        <div class="p-5 rounded-2xl bg-white border border-gray-200"><p class="text-xs text-gray-500 uppercase font-semibold">Total Products</p><p class="font-display font-bold text-2xl mt-1">${s.totalProducts}</p></div>
        <div class="p-5 rounded-2xl bg-white border border-gray-200"><p class="text-xs text-gray-500 uppercase font-semibold">Total Customers</p><p class="font-display font-bold text-2xl mt-1">${s.totalCustomers}</p></div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-6">
          <h2 class="font-display font-bold text-lg mb-4">Revenue Overview (Last 30 Days)</h2>
          <div class="flex items-end gap-2 h-44 pt-4 border-b border-gray-200">
            ${data.revenueSeries.length ? data.revenueSeries.map((d) => {
              const h = Math.max(10, Math.round((d.revenue / maxRev) * 140));
              return `<div class="flex-1 flex flex-col items-center gap-1" title="${esc(d.day)}: $${Number(d.revenue).toFixed(2)}">
                <div class="w-full max-w-[36px] bg-electric-orange rounded-t-lg" style="height:${h}px"></div>
                <span class="text-[10px] text-gray-500">${esc(d.day.slice(5))}</span>
              </div>`;
            }).join('') : '<p class="text-sm text-gray-500">No revenue data yet.</p>'}
          </div>
        </div>
        <div class="bg-white border border-gray-200 rounded-2xl p-6">
          <h2 class="font-display font-bold text-lg mb-4">Orders by Status</h2>
          <div class="space-y-3 text-sm">
            ${data.ordersByStatus.map((o) => `
              <div class="flex items-center justify-between p-2.5 rounded-xl bg-soft-gray">
                <span class="capitalize font-semibold">${esc(o.order_status)}</span>
                <span>${o.count} ($${Number(o.revenue).toFixed(2)})</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="bg-white border border-gray-200 rounded-2xl p-6 overflow-x-auto">
        <h2 class="font-display font-bold text-lg mb-4">Recent Transactions</h2>
        <table class="w-full text-sm text-left">
          <thead class="text-xs uppercase text-gray-500 border-b border-gray-200">
            <tr><th class="py-2 pr-4">Order #</th><th class="py-2 pr-4">Customer</th><th class="py-2 pr-4">Total</th><th class="py-2 pr-4">Payment</th><th class="py-2">Status</th></tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            ${data.recentTransactions.map((t) => `
              <tr>
                <td class="py-2.5 pr-4 font-semibold">${esc(t.order_number)}</td>
                <td class="py-2.5 pr-4">${esc(t.customer_name)}</td>
                <td class="py-2.5 pr-4 font-semibold">$${Number(t.total_amount).toFixed(2)}</td>
                <td class="py-2.5 pr-4 text-xs">${esc(t.payment_status)}</td>
                <td class="py-2.5"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-soft-gray capitalize">${esc(t.order_status)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function renderProducts() {
    const [{ products }, { categories }] = await Promise.all([api('/api/admin/products'), api('/api/admin/categories')]);
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Add New Product</h2>
        <form id="admin-add-product" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          <input type="text" name="name" required placeholder="Product Name" class="px-3 py-2 rounded-xl border border-gray-300">
          <input type="text" name="sku" required placeholder="SKU (e.g. AV-NEW-001)" class="px-3 py-2 rounded-xl border border-gray-300 uppercase">
          <select name="category_id" required class="px-3 py-2 rounded-xl border border-gray-300 bg-white">
            ${categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
          </select>
          <input type="number" step="0.01" name="price" required placeholder="Price ($)" class="px-3 py-2 rounded-xl border border-gray-300">
          <input type="number" step="0.01" name="discount_price" placeholder="Discount Price (optional)" class="px-3 py-2 rounded-xl border border-gray-300">
          <input type="number" name="stock_quantity" required placeholder="Stock Qty" value="25" class="px-3 py-2 rounded-xl border border-gray-300">
          <textarea name="description" required placeholder="Product description" class="sm:col-span-2 lg:col-span-3 px-3 py-2 rounded-xl border border-gray-300" rows="2"></textarea>
          <div class="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-4">
            <label class="text-xs flex items-center gap-1.5"><input type="checkbox" name="is_featured" value="1"> Featured</label>
            <label class="text-xs flex items-center gap-1.5"><input type="checkbox" name="is_trending" value="1"> Trending</label>
            <label class="text-xs flex items-center gap-1.5"><input type="checkbox" name="is_new_arrival" value="1" checked> New Arrival</label>
            <button type="submit" class="ml-auto px-5 py-2 rounded-xl bg-electric-orange text-white text-xs font-semibold">Create Product</button>
          </div>
        </form>
      </div>

      <div class="bg-white border border-gray-200 rounded-2xl p-6 overflow-x-auto">
        <h2 class="font-display font-bold text-lg mb-4">Product Inventory (${products.length})</h2>
        <table class="w-full text-sm text-left">
          <thead class="text-xs uppercase text-gray-500 border-b border-gray-200">
            <tr><th class="py-2 pr-3">Product</th><th class="py-2 pr-3">SKU</th><th class="py-2 pr-3">Category</th><th class="py-2 pr-3">Price</th><th class="py-2 pr-3">Stock</th><th class="py-2">Actions</th></tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            ${products.map((p) => `
              <tr>
                <td class="py-2.5 pr-3 font-semibold">${esc(p.name)}</td>
                <td class="py-2.5 pr-3 text-xs">${esc(p.sku)}</td>
                <td class="py-2.5 pr-3 text-xs">${esc(p.category_name)}</td>
                <td class="py-2.5 pr-3">$${Number(p.discount_price ?? p.price).toFixed(2)}</td>
                <td class="py-2.5 pr-3">${p.stock_quantity}</td>
                <td class="py-2.5 space-x-2">
                  <button type="button" class="text-xs text-red-600 hover:underline" data-del-prod="${p.id}">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById('admin-add-product').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd.entries());
      await api('/api/admin/products', { method: 'POST', body: JSON.stringify(body) });
      toast('Product created');
      renderProducts();
    });

    container.querySelectorAll('[data-del-prod]').forEach((b) => {
      b.addEventListener('click', async () => {
        await api(`/api/admin/products/${b.getAttribute('data-del-prod')}`, { method: 'DELETE' });
        toast('Product deleted');
        renderProducts();
      });
    });
  }

  async function renderCategories() {
    const { categories } = await api('/api/admin/categories');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Add Category</h2>
        <form id="admin-add-cat" class="flex flex-wrap gap-3 text-sm">
          <input type="text" name="name" required placeholder="Category Name" class="px-3 py-2 rounded-xl border border-gray-300">
          <input type="text" name="description" placeholder="Short description" class="flex-1 px-3 py-2 rounded-xl border border-gray-300">
          <button type="submit" class="px-5 py-2 rounded-xl bg-midnight text-white text-xs font-semibold">Add Category</button>
        </form>
      </div>
      <div class="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 class="font-display font-bold text-lg mb-4">Categories</h2>
        <div class="space-y-2 text-sm">
          ${categories.map((c) => `
            <div class="flex items-center justify-between p-3 rounded-xl bg-soft-gray">
              <div><strong>${esc(c.name)}</strong> <span class="text-xs text-gray-500">(${c.product_count} products)</span></div>
              <button type="button" data-del-cat="${c.id}" class="text-xs text-red-600 hover:underline">Delete</button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    document.getElementById('admin-add-cat').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/admin/categories', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
      toast('Category created');
      renderCategories();
    });
    container.querySelectorAll('[data-del-cat]').forEach((b) => {
      b.addEventListener('click', async () => {
        try {
          await api(`/api/admin/categories/${b.getAttribute('data-del-cat')}`, { method: 'DELETE' });
          toast('Category deleted');
          renderCategories();
        } catch (err) { toast(err.message, 'error'); }
      });
    });
  }

  async function renderOrders() {
    const { orders } = await api('/api/admin/orders');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 overflow-x-auto">
        <h2 class="font-display font-bold text-lg mb-4">Order Management (${orders.length})</h2>
        <table class="w-full text-sm text-left">
          <thead class="text-xs uppercase text-gray-500 border-b border-gray-200">
            <tr><th class="py-2 pr-3">Order #</th><th class="py-2 pr-3">Customer</th><th class="py-2 pr-3">Total</th><th class="py-2 pr-3">Tracking</th><th class="py-2">Status</th></tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            ${orders.map((o) => `
              <tr>
                <td class="py-2.5 pr-3 font-semibold">${esc(o.order_number)}</td>
                <td class="py-2.5 pr-3">${esc(o.customer_name)}<br><span class="text-xs text-gray-500">${esc(o.customer_email)}</span></td>
                <td class="py-2.5 pr-3 font-semibold">$${Number(o.total_amount).toFixed(2)}</td>
                <td class="py-2.5 pr-3 text-xs">${esc(o.tracking_number || '')}</td>
                <td class="py-2.5">
                  <select data-order-status="${o.id}" class="px-2.5 py-1 rounded-lg border border-gray-300 text-xs bg-white">
                    ${['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((st) => `<option value="${st}" ${o.order_status === st ? 'selected' : ''}>${st}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    container.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await api(`/api/admin/orders/${sel.getAttribute('data-order-status')}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ order_status: sel.value })
        });
        toast('Order status updated');
      });
    });
  }

  async function renderCustomers() {
    const { customers } = await api('/api/admin/customers');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 overflow-x-auto">
        <h2 class="font-display font-bold text-lg mb-4">Customers (${customers.length})</h2>
        <table class="w-full text-sm text-left">
          <thead class="text-xs uppercase text-gray-500 border-b border-gray-200">
            <tr><th class="py-2 pr-3">Name</th><th class="py-2 pr-3">Email</th><th class="py-2 pr-3">Orders</th><th class="py-2 pr-3">Spent</th><th class="py-2">Status</th></tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            ${customers.map((c) => `
              <tr>
                <td class="py-2.5 pr-3 font-semibold">${esc(c.full_name)}</td>
                <td class="py-2.5 pr-3 text-xs">${esc(c.email)}</td>
                <td class="py-2.5 pr-3">${c.order_count}</td>
                <td class="py-2.5 pr-3">$${Number(c.total_spent).toFixed(2)}</td>
                <td class="py-2.5">
                  <button type="button" data-toggle-cust="${c.id}" class="px-3 py-1 rounded-full text-xs font-semibold ${c.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}">
                    ${c.is_active ? 'Active' : 'Disabled'}
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    container.querySelectorAll('[data-toggle-cust]').forEach((b) => {
      b.addEventListener('click', async () => {
        await api(`/api/admin/customers/${b.getAttribute('data-toggle-cust')}/toggle`, { method: 'PATCH' });
        toast('Customer status updated');
        renderCustomers();
      });
    });
  }

  async function renderReviews() {
    const { reviews } = await api('/api/admin/reviews');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
        <h2 class="font-display font-bold text-lg mb-2">Customer Reviews (${reviews.length})</h2>
        ${reviews.map((r) => `
          <div class="p-4 rounded-xl bg-soft-gray flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p class="text-xs font-bold text-electric-orange">${esc(r.product_name)} &bull; ${r.rating}/5</p>
              <p class="text-sm font-semibold">${esc(r.reviewer_name)}: ${esc(r.title)}</p>
              <p class="text-xs text-gray-600">${esc(r.comment)}</p>
            </div>
            <div class="flex gap-2 shrink-0">
              <button type="button" data-toggle-rev="${r.id}" class="px-3 py-1 rounded-lg border text-xs font-semibold">${r.is_approved ? 'Hide' : 'Approve'}</button>
              <button type="button" data-del-rev="${r.id}" class="px-3 py-1 rounded-lg text-xs text-red-600">Delete</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    container.querySelectorAll('[data-toggle-rev]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/admin/reviews/${b.getAttribute('data-toggle-rev')}`, { method: 'PATCH' });
      toast('Review updated');
      renderReviews();
    }));
    container.querySelectorAll('[data-del-rev]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/admin/reviews/${b.getAttribute('data-del-rev')}`, { method: 'DELETE' });
      toast('Review deleted');
      renderReviews();
    }));
  }

  async function renderCoupons() {
    const { coupons } = await api('/api/admin/coupons');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Create Discount Coupon</h2>
        <form id="admin-add-coupon" class="grid grid-cols-1 sm:grid-cols-5 gap-3 text-sm">
          <input type="text" name="code" required placeholder="CODE (e.g. SAVE25)" class="px-3 py-2 rounded-xl border border-gray-300 uppercase">
          <select name="discount_type" class="px-3 py-2 rounded-xl border border-gray-300 bg-white">
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed ($)</option>
          </select>
          <input type="number" step="0.01" name="discount_value" required placeholder="Value" class="px-3 py-2 rounded-xl border border-gray-300">
          <input type="number" step="0.01" name="min_order_amount" placeholder="Min Order ($)" value="0" class="px-3 py-2 rounded-xl border border-gray-300">
          <button type="submit" class="px-4 py-2 rounded-xl bg-electric-orange text-white text-xs font-semibold">Create</button>
        </form>
      </div>
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-2 text-sm">
        <h2 class="font-display font-bold text-lg mb-3">Active Coupons</h2>
        ${coupons.map((c) => `
          <div class="flex items-center justify-between p-3 rounded-xl bg-soft-gray">
            <div><strong>${esc(c.code)}</strong> &mdash; ${c.discount_type === 'percentage' ? c.discount_value + '%' : '$' + c.discount_value} off (Min $${c.min_order_amount}) &bull; Used ${c.used_count}x</div>
            <button type="button" data-del-coupon="${c.id}" class="text-xs text-red-600 hover:underline">Delete</button>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById('admin-add-coupon').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
      toast('Coupon created');
      renderCoupons();
    });
    container.querySelectorAll('[data-del-coupon]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/admin/coupons/${b.getAttribute('data-del-coupon')}`, { method: 'DELETE' });
      toast('Coupon deleted');
      renderCoupons();
    }));
  }

  async function renderBlogs() {
    const { blogs } = await api('/api/admin/blogs');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
        <h2 class="font-display font-bold text-lg">Publish SEO Blog Article</h2>
        <form id="admin-add-blog" class="space-y-3 text-sm">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" name="title" required placeholder="Article Title" class="px-3 py-2 rounded-xl border border-gray-300">
            <input type="text" name="category" required placeholder="Category (e.g. Tech Guides)" class="px-3 py-2 rounded-xl border border-gray-300">
          </div>
          <input type="text" name="excerpt" required placeholder="Short excerpt" class="w-full px-3 py-2 rounded-xl border border-gray-300">
          <textarea name="content" rows="4" required placeholder="HTML content (<h2>, <p>, <a>...)" class="w-full px-3 py-2 rounded-xl border border-gray-300"></textarea>
          <button type="submit" class="px-5 py-2 rounded-xl bg-electric-orange text-white text-xs font-semibold">Publish Article</button>
        </form>
      </div>
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-2 text-sm">
        <h2 class="font-display font-bold text-lg mb-3">Published Articles (${blogs.length})</h2>
        ${blogs.map((b) => `
          <div class="flex items-center justify-between p-3 rounded-xl bg-soft-gray">
            <div><a href="/blog/${esc(b.slug)}" target="_blank" class="font-semibold hover:text-electric-orange">${esc(b.title)}</a> <span class="text-xs text-gray-500">(${esc(b.category)})</span></div>
            <button type="button" data-del-blog="${b.id}" class="text-xs text-red-600 hover:underline">Delete</button>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById('admin-add-blog').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api('/api/admin/blogs', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
      toast('Article published');
      renderBlogs();
    });
    container.querySelectorAll('[data-del-blog]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/admin/blogs/${b.getAttribute('data-del-blog')}`, { method: 'DELETE' });
      toast('Article deleted');
      renderBlogs();
    }));
  }

  async function renderSeo() {
    const { seo } = await api('/api/admin/seo');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-5">
        <h2 class="font-display font-bold text-lg">SEO Metadata Manager</h2>
        ${seo.map((s) => `
          <form class="seo-edit-form p-4 rounded-xl bg-soft-gray space-y-2 text-sm" data-page-key="${esc(s.page_key)}">
            <div class="flex items-center justify-between">
              <strong class="uppercase text-xs text-electric-orange">${esc(s.page_key)} (${esc(s.path)})</strong>
              <button type="submit" class="px-4 py-1.5 rounded-lg bg-midnight text-white text-xs font-semibold">Save</button>
            </div>
            <input type="text" name="title" value="${esc(s.title)}" required class="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white">
            <input type="text" name="description" value="${esc(s.description)}" required class="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white">
            <input type="text" name="keywords" value="${esc(s.keywords)}" placeholder="Keywords" class="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white">
          </form>
        `).join('')}
      </div>
    `;
    container.querySelectorAll('.seo-edit-form').forEach((f) => {
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        await api(`/api/admin/seo/${f.getAttribute('data-page-key')}`, {
          method: 'PUT',
          body: JSON.stringify(Object.fromEntries(new FormData(f)))
        });
        toast('SEO metadata saved');
      });
    });
  }

  async function renderPrivacy() {
    const { requests } = await api('/api/admin/privacy-requests');
    container.innerHTML = `
      <div class="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
        <h2 class="font-display font-bold text-lg">GDPR / Data Privacy Requests (${requests.length})</h2>
        ${requests.length ? requests.map((r) => `
          <div class="p-4 rounded-xl bg-soft-gray flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <strong class="uppercase text-xs text-electric-orange">${esc(r.request_type)}</strong> &bull; ${esc(r.email)}
              <p class="text-xs text-gray-600 mt-1">${esc(r.details || 'No extra details')}</p>
            </div>
            <select data-priv-id="${r.id}" class="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs">
              ${['pending', 'in_review', 'completed', 'rejected'].map((st) => `<option value="${st}" ${r.status === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        `).join('') : '<p class="text-sm text-gray-500">No privacy requests submitted yet.</p>'}
      </div>
    `;
    container.querySelectorAll('[data-priv-id]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await api(`/api/admin/privacy-requests/${sel.getAttribute('data-priv-id')}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: sel.value })
        });
        toast('Privacy request updated');
      });
    });
  }

  loadTab('overview');
})();
