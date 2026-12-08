import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { CustomTranslateService } from '../translate/custom-translate.service';

@Injectable({
  providedIn: 'root'
})
export class LocalizedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly customTranslateService = inject(CustomTranslateService);
  private readonly translateService = inject(TranslateService);

  private currentTitleKey: string | undefined;

  constructor() {
    super();
    this.translateService.onLangChange.subscribe((event) => {
      if (event?.lang) {
        this.document.documentElement.lang = event.lang;
      }
      this.applyTitle();
    });
  }

  public override updateTitle(routerState: RouterStateSnapshot): void {
    this.currentTitleKey = this.buildTitle(routerState);
    this.applyTitle();
    this.updateCanonicalAndUrl();
  }

  private applyTitle(): void {
    const key = this.currentTitleKey || 'page.title';
    const translated = this.customTranslateService.get(key);
    if (translated) {
      this.title.setTitle(translated);
      this.meta.updateTag({ property: 'og:title', content: translated });
    }
  }

  private updateCanonicalAndUrl(): void {
    const location = this.document?.location;
    if (!location?.href) {
      return;
    }

    const cleanUrl = `${location.origin}${location.pathname}`;
    this.meta.updateTag({ property: 'og:url', content: cleanUrl });

    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.href = cleanUrl;
  }
}
