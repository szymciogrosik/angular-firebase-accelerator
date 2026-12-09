import {ChangeDetectionStrategy, Component, input} from '@angular/core';

@Component({
  selector: 'app-brand-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      svg {
        width: 100%;
        height: 100%;
        display: block;
      }
    `
  ],
  template: `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      @if (showBackground()) {
        <rect width="64" height="64" rx="16" fill="var(--app-brand-icon-bg)" />
      }
      <path d="M36 12L17 36H31L28 52L47 28H33L36 12Z" fill="var(--app-brand-icon-fg)" />
    </svg>
  `
})
export class BrandIconComponent {
  readonly showBackground = input<boolean>(true);
}
