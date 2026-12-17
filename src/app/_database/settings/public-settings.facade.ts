import {computed, inject, Injectable} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {PublicSettingsService} from './public-settings.service';
import {PublicSettings} from '../../_models/settings/public-settings';
import {LoggerService} from '../../_services/logger/logger.service';
import {catchError, map, of} from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PublicSettingsFacade {
  private readonly settingsDb = inject(PublicSettingsService);
  private readonly logger = inject(LoggerService);

  public readonly settings = toSignal(
    this.settingsDb.getDocument('general').pipe(
      map(val => (val === undefined ? null : val)),
      catchError(err => {
        this.logger.error('Failed to load public settings', err);
        return of(null);
      })
    )
  );

  public readonly allowForRegistering = computed(() => this.settings()?.allowForRegistering ?? false);
  public readonly allowForProfilePictureChange = computed(() => this.settings()?.allowForProfilePictureChange ?? false);
  public readonly allowDarkMode = computed(() => this.settings()?.allowDarkMode ?? false);
  public readonly allowPwa = computed(() => this.settings()?.allowPwa ?? false);
  public readonly requireEmailVerification = computed(() => this.settings()?.requireEmailVerification ?? false);
  public readonly maintenanceMode = computed(() => this.settings()?.maintenanceMode ?? false);
  public readonly announcementsEnabled = computed(() => this.settings()?.announcementsEnabled ?? false);

  public async saveSettings(payload: PublicSettings): Promise<void> {
    const {id: _id, ...dataToUpdate} = payload;
    try {
      await this.settingsDb.update('general', dataToUpdate);
    } catch (e: unknown) {
      const code = (e as {code?: string} | null)?.code;
      if (code === 'not-found') {
        await this.settingsDb.setDocument('general', payload);
      } else {
        throw e;
      }
    }
  }
}
