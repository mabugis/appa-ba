export interface PhotoExif {
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutter?: string;
  iso?: number;
  format?: string;
  dimensions?: string;
}

export interface PhotoMeta {
  title: string;
  alt: string;
  date: string;
  location: string;
  tags: string[];
  raw: PhotoExif;
  fullSrc: string;
}

const parseMeta = (raw?: string): PhotoMeta | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PhotoMeta;
  } catch {
    return null;
  }
};

const formatCounter = (index: number, total: number): string =>
  `${String(index + 1).padStart(3, '0')} / ${String(total).padStart(3, '0')}`;

const renderExifRows = (container: HTMLElement, raw: PhotoExif): number => {
  container.innerHTML = '';
  const rows: [string, string | number | undefined][] = [
    ['Camera', raw.camera],
    ['Lens', raw.lens],
    ['Focal', raw.focalLength],
    ['Aperture', raw.aperture],
    ['Shutter', raw.shutter],
    ['ISO', raw.iso],
    ['Dimensions', raw.dimensions],
    ['Format', raw.format],
  ];

  let count = 0;
  for (const [label, value] of rows) {
    if (value === undefined || value === '') continue;
    const wrap = document.createElement('div');
    wrap.className = 'exif-row';
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = String(value);
    wrap.append(dt, dd);
    container.appendChild(wrap);
    count++;
  }
  return count;
};

export const setupPhotoLightbox = () => {
  const dialog = document.querySelector<HTMLDialogElement>(
    '[data-photo-dialog]',
  );
  if (!dialog) return;

  const stageEl = dialog.querySelector<HTMLElement>('[data-dialog-stage]');
  const dialogTitle = dialog.querySelector<HTMLElement>('[data-dialog-title]');
  const dialogSub = dialog.querySelector<HTMLElement>('[data-dialog-sub]');
  const dialogImg = dialog.querySelector<HTMLImageElement>('[data-dialog-img]');
  const dialogTags = dialog.querySelector<HTMLElement>('[data-dialog-tags]');
  const dialogRaw = dialog.querySelector<HTMLElement>('[data-dialog-raw]');
  const dialogEmpty = dialog.querySelector<HTMLElement>('[data-dialog-empty]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>(
    '[data-dialog-close]',
  );
  const prevBtn = dialog.querySelector<HTMLButtonElement>('[data-dialog-prev]');
  const nextBtn = dialog.querySelector<HTMLButtonElement>('[data-dialog-next]');
  const counterEl = dialog.querySelector<HTMLElement>('[data-dialog-counter]');

  const triggers = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-photo-open]'),
  );

  let currentIndex = -1;
  let activeOpenToken = 0;
  const preloaded = new Set<string>();

  const lockScroll = () => {
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight =
      scrollbarWidth > 0 ? `${scrollbarWidth}px` : '';
    document.documentElement.classList.add('is-lightbox-open');
    document.body.classList.add('is-lightbox-open');
  };

  const unlockScroll = () => {
    document.documentElement.classList.remove('is-lightbox-open');
    document.body.classList.remove('is-lightbox-open');
    document.body.style.paddingRight = '';
  };

  const preloadSrc = (url?: string) => {
    if (!url || preloaded.has(url)) return;
    preloaded.add(url);
    const img = new Image();
    img.src = url;
  };

  const preloadIndex = (index: number) => {
    const meta = parseMeta(triggers[index]?.dataset.photoMeta);
    preloadSrc(meta?.fullSrc);
  };

  const showPhoto = (index: number) => {
    if (index < 0 || index >= triggers.length) return;
    const meta = parseMeta(triggers[index]?.dataset.photoMeta);
    if (!meta) return;

    currentIndex = index;
    const openToken = ++activeOpenToken;
    const fullSrc = meta.fullSrc || '';

    if (dialogTitle) dialogTitle.textContent = meta.title;
    if (dialogSub) {
      const parts = [meta.date, meta.location].filter(Boolean);
      dialogSub.textContent = parts.join(' · ');
      dialogSub.hidden = parts.length === 0;
    }

    if (dialogImg) {
      dialogImg.alt = meta.alt || meta.title;
      if (fullSrc) {
        // Keep the previous image hidden until full-resolution decode finishes
        preloaded.add(fullSrc);
        const loader = new Image();
        loader.src = fullSrc;
        if (loader.complete && loader.naturalWidth > 0) {
          dialogImg.src = fullSrc;
          dialogImg.classList.remove('is-loading');
        } else {
          dialogImg.classList.add('is-loading');
          loader.onload = () => {
            if (activeOpenToken === openToken && dialog.open) {
              dialogImg.src = fullSrc;
              dialogImg.classList.remove('is-loading');
            }
          };
        }
      } else {
        dialogImg.removeAttribute('src');
        dialogImg.classList.remove('is-loading');
      }
    }

    if (dialogRaw) {
      const renderedCount = renderExifRows(dialogRaw, meta.raw);
      dialogRaw.hidden = renderedCount === 0;
      if (dialogEmpty) dialogEmpty.hidden = renderedCount > 0;
    }

    if (dialogTags) {
      dialogTags.innerHTML = '';
      dialogTags.hidden = meta.tags.length === 0;
      meta.tags.forEach((tag) => {
        const span = document.createElement('span');
        span.textContent = `#${tag}`;
        dialogTags.appendChild(span);
      });
    }

    if (counterEl) {
      counterEl.textContent = formatCounter(currentIndex, triggers.length);
    }

    if (prevBtn) prevBtn.disabled = currentIndex <= 0;
    if (nextBtn) nextBtn.disabled = currentIndex >= triggers.length - 1;

    if (!dialog.open) {
      lockScroll();
      dialog.showModal();
    }

    preloadIndex(currentIndex + 1);
    preloadIndex(currentIndex - 1);
  };

  triggers.forEach((trigger, index) => {
    const warm = () => preloadIndex(index);
    trigger.addEventListener('pointerenter', warm, { passive: true });
    trigger.addEventListener('focus', warm, { passive: true });
    trigger.addEventListener('click', () => showPhoto(index));
  });

  prevBtn?.addEventListener('click', () => showPhoto(currentIndex - 1));
  nextBtn?.addEventListener('click', () => showPhoto(currentIndex + 1));

  window.addEventListener('keydown', (e) => {
    if (!dialog.open) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      showPhoto(currentIndex + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });

  if (stageEl) {
    let touchStartX = 0;
    let touchStartY = 0;

    stageEl.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true },
    );

    stageEl.addEventListener(
      'touchend',
      (e) => {
        if (!dialog.open || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
          showPhoto(currentIndex + (dx < 0 ? 1 : -1));
        }
      },
      { passive: true },
    );
  }

  closeBtn?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    unlockScroll();
    dialogImg?.removeAttribute('src');
    dialogImg?.classList.remove('is-loading');
  });
};
