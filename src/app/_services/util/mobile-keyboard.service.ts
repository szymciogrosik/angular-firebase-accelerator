import {DOCUMENT} from '@angular/common';
import {DestroyRef, inject, Injectable} from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class MobileKeyboardService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  private scrollTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (typeof window === 'undefined') {
      return;
    }

    const updateKeyboardInset = () => {
      const vv = window.visualViewport;
      if (!vv) {
        return;
      }
      const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      this.document.documentElement.style.setProperty('--keyboard-inset', `${inset}px`);

      if (inset > 0) {
        this.scrollFocusedDialogInputIntoView();
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (!this.isDialogFormControl(target)) {
        return;
      }
      this.scheduleScrollIntoView(target);
    };

    const onFocusOut = () => {
      // Reset inset if keyboard closed without a final resize
      if (this.scrollTimeoutId) {
        clearTimeout(this.scrollTimeoutId);
        this.scrollTimeoutId = null;
      }
    };

    window.visualViewport?.addEventListener('resize', updateKeyboardInset);
    window.visualViewport?.addEventListener('scroll', updateKeyboardInset);
    this.document.addEventListener('focusin', onFocusIn, true);
    this.document.addEventListener('focusout', onFocusOut, true);

    this.destroyRef.onDestroy(() => {
      window.visualViewport?.removeEventListener('resize', updateKeyboardInset);
      window.visualViewport?.removeEventListener('scroll', updateKeyboardInset);
      this.document.removeEventListener('focusin', onFocusIn, true);
      this.document.removeEventListener('focusout', onFocusOut, true);
      if (this.scrollTimeoutId) {
        clearTimeout(this.scrollTimeoutId);
        this.scrollTimeoutId = null;
      }
      this.document.documentElement.style.removeProperty('--keyboard-inset');
    });
  }

  private isDialogFormControl(target: EventTarget | null): target is HTMLElement {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const isInput = target.matches('input, textarea, select, [contenteditable="true"]');
    return isInput && target.closest('.mat-mdc-dialog-container') !== null;
  }

  private scrollFocusedDialogInputIntoView(): void {
    const active = this.document.activeElement;
    if (this.isDialogFormControl(active)) {
      this.scheduleScrollIntoView(active);
    }
  }

  private scheduleScrollIntoView(element: HTMLElement): void {
    if (this.scrollTimeoutId) {
      clearTimeout(this.scrollTimeoutId);
    }
    this.scrollTimeoutId = setTimeout(() => {
      element.scrollIntoView({block: 'center', behavior: 'smooth'});
      this.scrollTimeoutId = null;
    }, 100);
  }
}
