import {DOCUMENT} from '@angular/common';
import {Injectable, inject} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {Meta, Title} from '@angular/platform-browser';
import {ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy} from '@angular/router';
import {TranslateService} from '@ngx-translate/core';
import {CustomTranslateService} from '../translate/custom-translate.service';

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
  private currentDescriptionKey: string | undefined;

  constructor() {
    super();
    this.translateService.onLangChange.pipe(takeUntilDestroyed()).subscribe(() => {
      this.applyTitleAndMeta();
    });
  }

  public override updateTitle(routerState: RouterStateSnapshot): void {
    this.currentTitleKey = this.buildTitle(routerState);
    this.currentDescriptionKey = this.extractDescriptionKey(routerState.root);
    this.applyTitleAndMeta();
    this.updateCanonicalAndUrl();
  }

  private extractDescriptionKey(route: ActivatedRouteSnapshot): string | undefined {
    let description: string | undefined = route.data?.['description'];
    let current = route;
    while (current.firstChild) {
      current = current.firstChild;
      if (current.data?.['description']) {
        description = current.data['description'];
      }
    }
    return description;
  }

  private applyTitleAndMeta(): void {
    const titleKey = this.currentTitleKey || 'page.title';
    const translatedTitle = this.customTranslateService.get(titleKey);
    if (translatedTitle) {
      this.title.setTitle(translatedTitle);
      this.meta.updateTag({property: 'og:title', content: translatedTitle});
      this.meta.updateTag({name: 'twitter:title', content: translatedTitle});
    }

    const descriptionKey = this.currentDescriptionKey || 'page.description';
    const translatedDescription = this.customTranslateService.get(descriptionKey);
    if (translatedDescription && translatedDescription !== descriptionKey) {
      this.meta.updateTag({name: 'description', content: translatedDescription});
      this.meta.updateTag({property: 'og:description', content: translatedDescription});
      this.meta.updateTag({name: 'twitter:description', content: translatedDescription});
    }
  }

  private updateCanonicalAndUrl(): void {
    const location = this.document?.location;
    if (!location?.href) {
      return;
    }

    const cleanUrl = `${location.origin}${location.pathname}`;
    this.meta.updateTag({property: 'og:url', content: cleanUrl});

    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.href = cleanUrl;
  }
}
