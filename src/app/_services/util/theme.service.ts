import {DestroyRef, Injectable, effect, inject} from '@angular/core';
import {BehaviorSubject} from 'rxjs';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'app-theme';
  private readonly DARK_THEME_CLASS = 'dark-theme';

  private allowDarkMode = new BehaviorSubject<boolean>(false);
  public allowDarkMode$ = this.allowDarkMode.asObservable();

  private isDarkTheme = new BehaviorSubject<boolean>(false);
  public isDarkTheme$ = this.isDarkTheme.asObservable();

  private facade = inject(PublicSettingsFacade);
  private destroyRef = inject(DestroyRef);

  constructor() {
    // Always start in light mode immediately
    this.applyTheme(false);

    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (mediaQuery?.addEventListener) {
      const listener = (event: MediaQueryListEvent) => {
        if (this.allowDarkMode.value && localStorage.getItem(this.THEME_KEY) === null) {
          this.isDarkTheme.next(event.matches);
          this.applyTheme(event.matches);
        }
      };
      mediaQuery.addEventListener('change', listener);
      this.destroyRef.onDestroy(() => mediaQuery.removeEventListener('change', listener));
    }

    effect(() => {
      const settings = this.facade.settings();
      if (settings !== undefined) {
        const allow = settings ? settings.allowDarkMode : false;
        this.allowDarkMode.next(allow);

        if (allow) {
          const savedTheme = localStorage.getItem(this.THEME_KEY);
          let isDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
          if (savedTheme !== null) {
            try {
              isDark = Boolean(JSON.parse(savedTheme));
            } catch {
              localStorage.removeItem(this.THEME_KEY);
            }
          }
          this.isDarkTheme.next(isDark);
          this.applyTheme(isDark);
        } else {
          this.isDarkTheme.next(false);
          this.applyTheme(false);
        }
      }
    });
  }

  public toggleTheme(): void {
    if (!this.allowDarkMode.value) return;
    const isDark = !this.isDarkTheme.value;
    this.isDarkTheme.next(isDark);
    localStorage.setItem(this.THEME_KEY, JSON.stringify(isDark));
    this.applyTheme(isDark);
  }

  private applyTheme(isDark: boolean): void {
    if (isDark) {
      document.body.classList.add(this.DARK_THEME_CLASS);
    } else {
      document.body.classList.remove(this.DARK_THEME_CLASS);
    }
  }
}
