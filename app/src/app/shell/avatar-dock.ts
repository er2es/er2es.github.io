import { Component, DestroyRef, afterNextRender, inject } from '@angular/core';

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** Paints the picture into the canvas, covering it, at the pixel size of the slot. */
function paint(canvas: HTMLCanvasElement, img: HTMLImageElement, slot: HTMLElement): void {
  const px = Math.max(1, Math.round(slot.getBoundingClientRect().width * (window.devicePixelRatio || 1)));
  canvas.width = px;
  canvas.height = px;
  // like `object-fit: cover`, in destination coordinates (the source rectangle of drawImage counts the file's own pixels, not the picture's size, which differ for a 2x file)
  const scale = Math.max(px / img.naturalWidth, px / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  canvas.getContext('2d')?.drawImage(img, (px - w) / 2, (px - h) / 2, w, h);
  canvas.dataset['src'] = img.currentSrc || img.src;
}

/**
 * The hero portrait hands itself over to the header as the visitor scrolls: it drains away from the top (its top edge sinks
 * until nothing is left) while the small slot in the header, next to the monogram, fills with the same photo from the bottom,
 * like a loading bar, and the name is written out beside it. Nothing flies and nothing is copied over the page: this only sets
 * one number, `--p` (0 to 1, from the scroll position, so it runs backwards when scrolling back), on the hero portrait and on
 * the header's brand (avatar and name); their styles do the rest.
 * The slot holds the monogram until the photo is nearly full and then pushes it out (see `.filled`). Under reduced motion the
 * hand-over is not played: the slot is simply full once the portrait has left.
 * One passive scroll listener, one frame at a time.
 */
@Component({
  selector: 'app-avatar-dock',
  template: '',
})
export class AvatarDock {
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      let raf = 0;
      let box: HTMLElement | null = null;
      let painting = false;

      const frame = (): void => {
        raf = 0;
        const img = document.querySelector<HTMLImageElement>('.portrait img');
        const slot = document.querySelector<HTMLElement>('.avatar-slot');
        const fill = slot?.querySelector<HTMLCanvasElement>('canvas.fill');
        if (!img || !slot || !fill) return;
        // the small photo is painted from the hero's own picture once it is in: nothing is requested a second time (an image with the same address, set while the first is on its way, starts a second download)
        if (!img.complete) img.addEventListener('load', request, { once: true });
        else if (img.naturalWidth && fill.dataset['src'] !== (img.currentSrc || img.src) && !painting) {
          painting = true;
          img.decode().then(() => paint(fill, img, slot)).catch(() => undefined).finally(() => (painting = false));
        }

        const nextBox = img.closest<HTMLElement>('.portrait');
        if (box && box !== nextBox) box.style.removeProperty('--p');
        box = nextBox;
        // at the top there is nothing to hand over: no layout is read
        const brand = slot.parentElement!; // the avatar and the name: both follow the same number
        if (window.scrollY === 0) {
          box?.style.setProperty('--p', '0');
          brand.style.setProperty('--p', '0');
          box?.classList.remove('docked');
          slot.classList.remove('filled');
          return;
        }

        // the hand-over spans the scroll distance that carries the portrait's bottom edge under the header
        const distance = img.getBoundingClientRect().bottom + window.scrollY - slot.getBoundingClientRect().bottom;
        const raw = distance > 0 ? clamp01(window.scrollY / distance) : 1;
        const p = reduce.matches ? (raw >= 1 ? 1 : 0) : raw;
        box?.style.setProperty('--p', p.toFixed(3));
        brand.style.setProperty('--p', p.toFixed(3));
        box?.classList.toggle('docked', p >= 0.999); // the hero portrait is spent: nothing left to point at
        slot.classList.toggle('filled', p >= 0.92); // the monogram in the slot leaves just before the photo is full
      };

      const request = (): void => {
        if (!raf) raf = requestAnimationFrame(frame);
      };
      window.addEventListener('scroll', request, { passive: true });
      window.addEventListener('resize', request);
      request();
      destroy.onDestroy(() => {
        window.removeEventListener('scroll', request);
        window.removeEventListener('resize', request);
        cancelAnimationFrame(raf);
        box?.style.removeProperty('--p');
        box?.classList.remove('docked');
      });
    });
  }
}
