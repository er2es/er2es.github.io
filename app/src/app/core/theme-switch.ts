import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { Theme } from './theme';

/** The light/dark switch of the two project pages: one button in the top bar. It starts from what the system prefers and keeps the choice. */
@Component({
  selector: 'app-theme-switch',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="ts" role="switch" [attr.aria-checked]="theme.shown() === 'dark'" (click)="flip($event)">
      <span class="ts-track" aria-hidden="true"><i></i></span>Dark<span class="sr-only"> mode</span>
    </button>
  `,
  styles: [`
    .ts { display: inline-flex; align-items: center; gap: .5rem; min-height: 2.75rem; padding: 0; background: none; border: 0; color: inherit; font: inherit; letter-spacing: inherit; text-transform: inherit; cursor: pointer; }
    .ts-track { position: relative; width: 2.25rem; height: 1.25rem; border: 1.5px solid currentColor; border-radius: 999px; }
    .ts-track i { position: absolute; top: 2px; left: 2px; width: .875rem; height: .875rem; border-radius: 50%; background: currentColor; transition: translate var(--dur-fade) var(--ease-out); }
    .ts[aria-checked='true'] .ts-track i { translate: 1rem 0; }
    @media (prefers-reduced-motion: reduce) { .ts-track i { transition: none; } }
  `],
})
export class ThemeSwitch {
  protected readonly theme = inject(Theme);

  protected flip(e: Event): void {
    this.theme.set(this.theme.shown() === 'dark' ? 'light' : 'dark', e.currentTarget as Element);
  }
}
