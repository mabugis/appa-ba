export const setupBlogPreviewFitting = () => {
  const rows = Array.from(
    document.querySelectorAll<HTMLElement>('[data-post-row]'),
  );
  if (rows.length === 0) return;

  const fitRow = (row: HTMLElement) => {
    const container = row.querySelector<HTMLElement>('[data-media-previews]');
    const moreEl = row.querySelector<HTMLElement>('[data-preview-more]');
    if (!container || !moreEl) return;

    const cards = Array.from(
      container.querySelectorAll<HTMLElement>('[data-preview-card]'),
    );
    if (cards.length === 0) return;

    // Switch off CSS NoScript fallbacks and reveal all cards briefly to measure widths
    container.dataset.jsLayout = 'true';
    for (const card of cards) card.hidden = false;
    moreEl.hidden = true;

    const rowWidth = row.clientWidth;
    const isCompact = window.matchMedia('(max-width: 40rem)').matches;
    const rowGap = isCompact ? 16 : 24;
    const minTextWidth = isCompact ? 165 : 220;
    const overlap = isCompact ? 14 : 18;
    const moreReserve = 34;

    const available = Math.max(0, rowWidth - minTextWidth - rowGap);
    const widths = cards.map((card) => card.getBoundingClientRect().width);

    let totalWidth = 0;
    for (let i = 0; i < widths.length; i++) {
      totalWidth += widths[i] - (i > 0 ? overlap : 0);
    }

    let visibleCount = cards.length;
    if (totalWidth > available) {
      visibleCount = 1;
      let used = widths[0];
      for (let i = 1; i < widths.length; i++) {
        const next = used + widths[i] - overlap;
        const needsMore = i < widths.length - 1;
        const limit = needsMore ? available - moreReserve : available;
        if (next <= limit) {
          used = next;
          visibleCount = i + 1;
        } else {
          break;
        }
      }
    }

    for (let i = 0; i < cards.length; i++) {
      cards[i].hidden = i >= visibleCount;
    }

    const remaining = cards.length - visibleCount;
    moreEl.textContent = remaining > 0 ? `+${remaining}` : '';
    moreEl.hidden = remaining <= 0;
  };

  const fitAll = () => rows.forEach(fitRow);

  fitAll();
  const observer = new ResizeObserver(fitAll);
  for (const row of rows) observer.observe(row);
  window.addEventListener('resize', fitAll, { passive: true });
};
