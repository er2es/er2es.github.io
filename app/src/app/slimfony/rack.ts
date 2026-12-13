import { Component, ViewEncapsulation } from '@angular/core';

/** The chain as a patch panel: the request goes in down the left cable, through every unit, and the response comes back up the right one. Order only: no unit is drawn longer than another. */
@Component({
  selector: 'app-sl-rack',
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="sl-rack">
      <p class="sl-end sl-in">Request in</p>
      <ol class="sl-units">
        <li><div><b>MetricsMiddleware</b><span>Counters and histograms in shared APCu memory. A protected <code>/metrics</code>.</span></div></li>
        <li><div><b>RequestIdMiddleware</b><span>Request id, trace id, a span id of its own, the <code>traceparent</code> for outgoing calls. Forged values are replaced.</span></div></li>
        <li><div><b>SecurityHeadersMiddleware</b><span>Secure response headers.</span></div></li>
        <li><div><b>BodySizeLimitMiddleware</b><span>413 on a too large body, declared or chunked.</span></div></li>
        <li><div><b>AuthMiddleware</b><span>Deny by default. <code>_public</code> and <code>_scopes</code> are route defaults.</span></div></li>
        <li><div><b>Router</b><span>A 404, or a 405 with <code>Allow</code>, comes back as <code>application/problem+json</code>.</span></div></li>
        <li><div><b>Controller</b><span>An invokable service. Errors become <code>application/problem+json</code>.</span></div></li>
      </ol>
      <p class="sl-end sl-out">Response out</p>
      <span class="sl-rail sl-rl" aria-hidden="true"><i></i></span>
      <span class="sl-rail sl-rr" aria-hidden="true"><i></i></span>
    </div>
  `,
  styles: [`
    app-sl-rack { display: block; }
    .sl-rack { position: relative; padding: 0 0 0 0; }
    .sl-end { margin: 0; padding: .35rem 3.5rem; font: 400 .6875rem/1 var(--mono); letter-spacing: .12em; text-transform: uppercase; color: var(--ink-2); }
    .sl-out { text-align: right; }
    .sl-units { list-style: none; margin: 0; padding: 0; }
    .sl-units li { position: relative; padding: .45rem 3.5rem;
      background:
        linear-gradient(var(--ink), var(--ink)) left .85rem center / 2.65rem 2px no-repeat,
        linear-gradient(var(--ink), var(--ink)) right .85rem center / 2.65rem 2px no-repeat; }
    .sl-units li::before, .sl-units li::after { content: ''; position: absolute; top: 50%; width: .8rem; height: .8rem; margin-top: -.4rem; border: 2px solid var(--ink); border-radius: 999px; background: var(--bd); }
    .sl-units li::before { left: calc(.85rem + 1px - .4rem); } .sl-units li::after { right: calc(.85rem + 1px - .4rem); }
    .sl-units div { display: grid; gap: .15rem; padding: .7rem 1rem; border: 1.5px solid var(--ink); background-color: var(--panel);
      background-image: radial-gradient(circle at .5rem .5rem, var(--ink) 1.5px, transparent 2px), radial-gradient(circle at calc(100% - .5rem) .5rem, var(--ink) 1.5px, transparent 2px), radial-gradient(circle at .5rem calc(100% - .5rem), var(--ink) 1.5px, transparent 2px), radial-gradient(circle at calc(100% - .5rem) calc(100% - .5rem), var(--ink) 1.5px, transparent 2px); }
    .sl-units b { font: 700 .9375rem/1.3 var(--mono); overflow-wrap: anywhere; }
    .sl-units span { font-size: .875rem; color: var(--ink-2); line-height: 1.4; }
    .sl-rail { position: absolute; top: 1.4rem; bottom: 1.4rem; width: 2px; background: var(--ink); }
    .sl-rl { left: .85rem; } .sl-rr { right: .85rem; }
    .sl-rail i { position: absolute; left: -.4rem; width: .9rem; height: .9rem; border-radius: 999px; background: var(--signal); opacity: 0; }
    .sl-rl i { top: 0; animation: sl-down 3.6s linear 3 both; }
    .sl-rr i { bottom: 0; animation: sl-up 3.6s linear 3 both; }
    @keyframes sl-down { 0% { opacity: 1; top: 0; } 45% { opacity: 1; top: calc(100% - .9rem); } 46%, 100% { opacity: 0; top: calc(100% - .9rem); } }
    @keyframes sl-up { 0%, 50% { opacity: 0; bottom: 0; } 51% { opacity: 1; bottom: 0; } 95% { opacity: 1; bottom: calc(100% - .9rem); } 100% { opacity: 0; bottom: calc(100% - .9rem); } }
    @media (prefers-reduced-motion: reduce) { .sl-rail i { animation: none; } }
    @media (max-width: 30rem) { .sl-units li, .sl-end { padding-left: 2.6rem; padding-right: 2.6rem; } .sl-units li { background-size: 1.75rem 2px, 1.75rem 2px; } .sl-units div { padding: .6rem .7rem; } }
  `],
})
export class SlimRack {}
