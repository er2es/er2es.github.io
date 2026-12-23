import { TestBed } from '@angular/core/testing';
import { Theme } from './theme';
import { ThemeSwitch } from './theme-switch';

describe('ThemeSwitch', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  it('says which theme is shown, and turns it over with every press', async () => {
    const fixture = TestBed.createComponent(ThemeSwitch);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    expect(button.getAttribute('aria-checked')).toBe('false');
    for (const [shown, checked] of [['dark', 'true'], ['light', 'false']] as const) {
      button.click();
      await fixture.whenStable();
      expect(TestBed.inject(Theme).shown()).toBe(shown);
      expect(button.getAttribute('aria-checked')).toBe(checked);
    }
  });
});
