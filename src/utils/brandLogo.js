function renderBrandLogo({ theme = 'light', compact = false, href = '/' } = {}) {
  const isDark = theme === 'dark';
  const titleColor = isDark ? 'text-white' : 'text-midnight';
  const tagColor = isDark ? 'text-gray-400' : 'text-gray-500';
  const imgSize = compact ? 'h-9 w-9 sm:h-11 sm:w-11' : 'h-11 w-11';
  const iconWrap = isDark ? 'bg-white/10 p-0.5 rounded-xl' : '';

  const inner = `
    <span class="inline-flex items-center gap-3 shrink-0">
      <img src="/assets/images/av-logo.svg" alt="AV — Aesthetic Ventures" class="${imgSize} object-contain object-center shrink-0 ${iconWrap}">
      <span class="flex flex-col leading-none">
        <span class="font-display font-bold text-base sm:text-lg tracking-wider ${titleColor}">AV</span>
        <span class="text-[9px] sm:text-[10px] font-medium tracking-[0.14em] uppercase ${tagColor} mt-0.5 whitespace-nowrap">Aesthetic Ventures</span>
      </span>
    </span>
  `;

  if (!href) return inner;
  return `<a href="${href}" class="inline-flex items-center shrink-0 focus:outline-none" aria-label="AV — Aesthetic Ventures Home">${inner}</a>`;
}

module.exports = { renderBrandLogo };
