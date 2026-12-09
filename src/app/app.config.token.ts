import {InjectionToken} from '@angular/core';
import {AppEnvironment, SocialLinksConfig} from '../environments/environment.model';

export type {SocialLinksConfig};
export type AppConfig = AppEnvironment;

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');
