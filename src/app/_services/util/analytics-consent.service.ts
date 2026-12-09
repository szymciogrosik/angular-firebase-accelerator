import {Injectable, inject, signal} from '@angular/core';
import {FirebaseApp} from '@angular/fire/app';
import {Analytics, getAnalytics, setAnalyticsCollectionEnabled} from 'firebase/analytics';
import {LoggerService} from '../logger/logger.service';

export type CookieConsentChoice = 'all' | 'essential';

const CONSENT_KEY = 'cookie_consent';

@Injectable({
  providedIn: 'root'
})
export class AnalyticsConsentService {
  private readonly firebaseApp = inject(FirebaseApp, {optional: true});
  private readonly logger = inject(LoggerService);

  private analyticsInstance: Analytics | null = null;

  private readonly _consent = signal<CookieConsentChoice | null>(this.readStoredConsent());
  public readonly consent = this._consent.asReadonly();

  public readonly bannerVisible = signal<boolean>(false);

  public initBanner(): void {
    if (!this._consent()) {
      setTimeout(() => this.bannerVisible.set(true), 800);
    } else if (this._consent() === 'all') {
      this.enableAnalytics();
    }
  }

  public openPreferences(): void {
    this.bannerVisible.set(true);
  }

  public accept(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CONSENT_KEY, 'all');
    }
    this._consent.set('all');
    this.bannerVisible.set(false);
    this.enableAnalytics();
  }

  public reject(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CONSENT_KEY, 'essential');
    }
    this._consent.set('essential');
    this.bannerVisible.set(false);
    this.disableAnalytics();
  }

  private enableAnalytics(): void {
    if (typeof window === 'undefined' || !this.firebaseApp) {
      return;
    }
    try {
      if (!this.analyticsInstance) {
        this.analyticsInstance = getAnalytics(this.firebaseApp);
      }
      setAnalyticsCollectionEnabled(this.analyticsInstance, true);
    } catch (err) {
      this.logger.warn('Failed to initialize Firebase Analytics:', err);
    }
  }

  private disableAnalytics(): void {
    if (typeof window === 'undefined' || !this.firebaseApp) {
      return;
    }
    try {
      if (!this.analyticsInstance) {
        this.analyticsInstance = getAnalytics(this.firebaseApp);
      }
      setAnalyticsCollectionEnabled(this.analyticsInstance, false);
    } catch (err) {
      this.logger.warn('Failed to disable Firebase Analytics:', err);
    }
  }

  private readStoredConsent(): CookieConsentChoice | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const stored = localStorage.getItem(CONSENT_KEY);
    if (stored === 'all' || stored === 'essential') {
      return stored;
    }
    return stored !== null ? 'all' : null;
  }
}
