import {DOCUMENT, registerLocaleData} from '@angular/common';
import {Injectable, inject, signal} from '@angular/core';
import {TranslateService, Translation} from '@ngx-translate/core';
import {APP_CONFIG} from '../../app.config.token';
import {DateAdapter} from '@angular/material/core';
import localePl from '@angular/common/locales/pl';
import localeEn from '@angular/common/locales/en';
import {LanguageEnum} from './language-enum';
import {firstValueFrom} from 'rxjs';
import {Settings} from 'luxon';

@Injectable({
  providedIn: 'root'
})
export class CustomTranslateService {
  private readonly appConfig = inject(APP_CONFIG);
  private readonly translateService = inject(TranslateService);
  private readonly dateAdapter = inject(DateAdapter<unknown>);
  private readonly document = inject(DOCUMENT);

  private readonly _selectedLanguage = signal<string | null>(null);
  public readonly selectedLanguage = this._selectedLanguage.asReadonly();

  public setLanguage(language: string): void {
    const resolvedLanguage = this.isSupportedLanguage(language) ? language : this.appConfig.default_language;
    const localeData = this.findApplicationLocalLanguage(resolvedLanguage);
    this.translateService.use(resolvedLanguage);
    this.dateAdapter.setLocale(resolvedLanguage);
    Settings.defaultLocale = resolvedLanguage;
    registerLocaleData(localeData);
    this.document.documentElement.lang = resolvedLanguage;
    localStorage.setItem(this.appConfig.selected_language_key, resolvedLanguage);

    this._selectedLanguage.set(resolvedLanguage);
  }

  private isSupportedLanguage(language: string): boolean {
    return language === LanguageEnum.POLISH || language === LanguageEnum.ENGLISH;
  }

  private findApplicationLocalLanguage(language: string): unknown {
    switch (language) {
      case LanguageEnum.POLISH:
        return localePl;
      case LanguageEnum.ENGLISH:
        return localeEn;
      default:
        return localeEn;
    }
  }

  public get(key: string): string {
    return this.translateService.instant(key);
  }

  public getPromise(key: string): Promise<Translation> {
    return firstValueFrom(this.translateService.get(key));
  }
}
