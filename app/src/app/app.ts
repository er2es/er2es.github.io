import { PlatformLocation } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FuzzphonyPage } from './fuzzphony/page';
import { Home } from './home';
import { SlimfonyPage } from './slimfony/page';

/** Prerendered kinds of page, told apart by their path (there is no router in the browser): the CV (/ and /hu/) and the project pages. Each kind is a lazy chunk (prerendered in full, hydrated at once; build-docs.mjs lets the browser fetch it beside the main bundle), so no page carries another one. */
@Component({
  selector: 'app-root',
  imports: [Home, FuzzphonyPage, SlimfonyPage],
  template: `@switch (page) { @case ('fuzzphony') { @defer (hydrate on immediate) { <app-fuzzphony /> } } @case ('slimfony') { @defer (hydrate on immediate) { <app-slimfony /> } } @default { @defer (hydrate on immediate) { <app-home /> } } }`,
})
export class App {
  protected readonly page = /^\/(fuzzphony|slimfony)(\/|$)/.exec(inject(PlatformLocation).pathname)?.[1] ?? 'cv';
}
