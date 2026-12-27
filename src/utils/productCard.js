const { escapeHtml } = require('./validators');

function renderProductCard(p) {
  const hasDiscount = p.discount_price !== null && p.discount_price < p.price;
  const displayPrice = hasDiscount ? p.discount_price : p.price;
  const badge = p.is_new_arrival
    ? '<span class="absolute top-3 left-3 z-10 bg-midnight text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">New</span>'
    : hasDiscount
      ? '<span class="absolute top-3 left-3 z-10 bg-electric-orange text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">Sale</span>'
      : '';

  const imgSrc = p.primary_image || '/assets/images/product-fallback.svg';

  return `
    <article class="product-card bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col h-full reveal">
      <div class="relative product-image-zoom bg-soft-gray aspect-square w-full flex items-center justify-center overflow-hidden p-3">
        <a href="/product/${escapeHtml(p.slug)}" class="w-full h-full flex items-center justify-center">
          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(p.name)}" loading="lazy"
            onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
            class="w-full h-[260px] lg:h-[272px] max-h-full object-contain object-center rounded-xl">
        </a>
        ${badge}
        <button type="button" data-wishlist-id="${p.id}" aria-label="Save ${escapeHtml(p.name)} to wishlist"
          class="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-electric-orange transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
        </button>
        <button type="button" data-quick-view="${escapeHtml(p.slug)}"
          class="absolute bottom-3 left-3 right-3 z-10 py-2 rounded-xl bg-white/95 hover:bg-midnight hover:text-white text-midnight text-xs font-semibold shadow-sm transition-colors opacity-95">
          Quick View
        </button>
      </div>
      <div class="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wider text-gray-400 truncate">${escapeHtml(p.category_name || '')}</p>
          <h3 class="font-display font-semibold text-sm sm:text-base text-midnight mt-1 line-clamp-2 min-h-[2.75rem]">
            <a href="/product/${escapeHtml(p.slug)}" class="hover:text-electric-orange transition-colors">${escapeHtml(p.name)}</a>
          </h3>
          <div class="flex items-center gap-1.5 mt-1.5 text-xs text-gray-500">
            <span class="text-electric-orange font-semibold">&#9733; ${Number(p.rating || 4.8).toFixed(1)}</span>
            <span>(${p.review_count || 0})</span>
          </div>
        </div>
        <div class="flex items-center justify-between pt-3 border-t border-gray-100 mt-auto">
          <div class="flex items-baseline gap-2">
            <span class="font-display font-bold text-base text-midnight">$${Number(displayPrice).toFixed(2)}</span>
            ${hasDiscount ? `<span class="text-xs text-gray-400 line-through">$${Number(p.price).toFixed(2)}</span>` : ''}
          </div>
          <button type="button" data-add-cart="${p.id}"
            class="px-3.5 py-2 rounded-lg bg-midnight hover:bg-electric-orange text-white text-xs font-semibold transition-colors shrink-0">
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  `;
}

module.exports = { renderProductCard };
