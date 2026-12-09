import {Injectable, effect, inject, signal} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'app-theme';
  private readonly DARK_THEME_CLASS = 'dark-theme';
  private readonly LIGHT_THEME_COLOR = '#123836';
  private readonly DARK_THEME_COLOR = '#141e1e';

  private readonly _allowDarkMode = signal<boolean>(false);
  public readonly allowDarkMode = this._allowDarkMode.asReadonly();
  public readonly allowDarkMode$ = toObservable(this._allowDarkMode);

  private readonly _isDarkTheme = signal<boolean>(this.readSavedTheme());
  public readonly isDarkTheme = this._isDarkTheme.asReadonly();
  public readonly isDarkTheme$ = toObservable(this._isDarkTheme);

  private readonly facade = inject(PublicSettingsFacade);

  constructor() {
    this.applyTheme(this._isDarkTheme());

    effect(() => {
      const settings = this.facade.settings();
      if (settings !== undefined) {
        const allow = settings ? settings.allowDarkMode : false;
        this._allowDarkMode.set(allow);

        if (allow) {
          const isDark = this.readSavedTheme();
          this._isDarkTheme.set(isDark);
          this.applyTheme(isDark);
        } else {
          this._isDarkTheme.set(false);
          this.applyTheme(false);
        }
      }
    });
  }

  public toggleTheme(): void {
    if (!this._allowDarkMode()) return;
    const isDark = !this._isDarkTheme();
    this._isDarkTheme.set(isDark);
    localStorage.setItem(this.THEME_KEY, JSON.stringify(isDark));
    this.applyTheme(isDark);
  }

  private readSavedTheme(): boolean {
    if (typeof localStorage === 'undefined') return false;
    const savedTheme = localStorage.getItem(this.THEME_KEY);
    if (savedTheme === null) return false;
    try {
      return Boolean(JSON.parse(savedTheme));
    } catch {
      localStorage.removeItem(this.THEME_KEY);
      return false;
    }
  }

  private applyTheme(isDark: boolean): void {
    if (isDark) {
      document.body.classList.add(this.DARK_THEME_CLASS);
    } else {
      document.body.classList.remove(this.DARK_THEME_CLASS);
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? this.DARK_THEME_COLOR : this.LIGHT_THEME_COLOR);
    }
  }
}
