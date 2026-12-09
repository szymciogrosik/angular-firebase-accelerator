import {Injectable, InjectionToken, inject} from '@angular/core';
import {APP_CONFIG} from '../../app.config.token';

export interface ErrorReporter {
  captureException(error: unknown, context?: Record<string, unknown>): void;
}

export const ERROR_REPORTER = new InjectionToken<ErrorReporter>('ERROR_REPORTER');

@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private readonly errorReporter = inject(ERROR_REPORTER, {optional: true});
  private readonly appConfig = inject(APP_CONFIG, {optional: true});

  public debug(message: string, ...args: unknown[]): void {
    if (!this.appConfig?.production) {
      console.debug(message, ...args);
    }
  }

  public info(message: string, ...args: unknown[]): void {
    if (!this.appConfig?.production) {
      console.info(message, ...args);
    }
  }

  public warn(message: string, ...args: unknown[]): void {
    console.warn(message, ...args);
  }

  public error(message: string, error?: unknown, context?: Record<string, unknown>): void {
    if (error !== undefined) {
      console.error(message, error);
    } else {
      console.error(message);
    }

    if (this.errorReporter) {
      this.errorReporter.captureException(error ?? new Error(message), {
        message,
        ...context
      });
    }
  }
}
