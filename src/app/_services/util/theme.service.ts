import {Injectable, effect, inject, signal} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'app-theme';
  private readonly DARK_THEME_CLASS = 'dark-theme';
  private readonly THEME_TRANSITION_CLASS = 'theme-transitioning';
  private readonly LIGHT_THEME_COLOR = '#123836';
  private readonly DARK_THEME_COLOR = '#141e1e';
  private transitionTimer: ReturnType<typeof setTimeout> | null = null;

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
    const apply = (): void => {
      this._isDarkTheme.set(isDark);
      localStorage.setItem(this.THEME_KEY, JSON.stringify(isDark));
      this.applyTheme(isDark);
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & {startViewTransition?: (cb: () => void) => unknown};

    if (!prefersReducedMotion && typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(apply);
      return;
    }

    if (this.transitionTimer) {
      clearTimeout(this.transitionTimer);
    }
    document.documentElement.classList.add(this.THEME_TRANSITION_CLASS);
    apply();
    this.transitionTimer = setTimeout(() => {
      document.documentElement.classList.remove(this.THEME_TRANSITION_CLASS);
      this.transitionTimer = null;
    }, 320);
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
