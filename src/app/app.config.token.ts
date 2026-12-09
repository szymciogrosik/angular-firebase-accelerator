import {InjectionToken} from '@angular/core';

export interface SocialLinksConfig {
  readonly instagram?: string;
  readonly facebook?: string;
  readonly github?: string;
}

export interface AppConfig {
  readonly production: boolean;
  readonly useEmulators?: boolean;
  readonly appCheckSiteKey?: string;
  readonly buildVersion: string;
  readonly default_language: string;
  readonly selected_language_key: string;
  readonly firebase: {
    readonly apiKey: string;
    readonly authDomain: string;
    readonly projectId: string;
    readonly messagingSenderId: string;
    readonly appId: string;
    readonly measurementId: string;
  };
  readonly cloudinary: {
    readonly cloudName: string;
    readonly uploadPreset: string;
  };
  readonly socialLinks?: SocialLinksConfig;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');
