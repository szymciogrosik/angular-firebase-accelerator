import {ChangeDetectionStrategy, Component, effect, signal, inject} from '@angular/core';
import {PublicSettingsFacade} from '../../../../_database/settings/public-settings.facade';
import {FormBuilder, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {SnackbarService} from '../../../../_services/util/snackbar.service';
import {CustomTranslateService} from '../../../../_services/translate/custom-translate.service';
import {LoggerService} from '../../../../_services/logger/logger.service';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {TranslatePipe} from '@ngx-translate/core';
import {SkeletonComponent} from '../../../../_shared-components/skeleton/skeleton.component';

@Component({
  selector: 'app-public-settings',
  standalone: true,
  imports: [ReactiveFormsModule, MatSlideToggleModule, SkeletonComponent, TranslatePipe],
  templateUrl: './public-settings.component.html',
  styleUrl: './public-settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PublicSettingsComponent {
  settingsForm: FormGroup;
  readonly loading = signal<boolean>(true);
  readonly saving = signal<boolean>(false);

  private formBuilder = inject(FormBuilder);
  private facade = inject(PublicSettingsFacade);
  private snackbarService = inject(SnackbarService);
  private translateService = inject(CustomTranslateService);
  private logger = inject(LoggerService);

  constructor() {
    this.settingsForm = this.formBuilder.group({
      allowForRegistering: [false],
      allowForProfilePictureChange: [false],
      allowDarkMode: [false],
      allowPwa: [false],
      requireEmailVerification: [false],
      maintenanceMode: [false],
      announcementsEnabled: [false]
    });

    effect(() => {
      const settings = this.facade.settings();
      if (settings !== undefined) {
        // Finished fetching
        this.settingsForm.patchValue(
          settings || {
            allowForRegistering: false,
            allowForProfilePictureChange: false,
            allowDarkMode: false,
            allowPwa: false,
            requireEmailVerification: false,
            maintenanceMode: false,
            announcementsEnabled: false
          }
        );
        this.loading.set(false);
      }
    });
  }

  async saveSettings(): Promise<void> {
    this.saving.set(true);
    this.settingsForm.disable();
    try {
      const payload = {
        allowForRegistering: this.settingsForm.getRawValue().allowForRegistering,
        allowForProfilePictureChange: this.settingsForm.getRawValue().allowForProfilePictureChange,
        allowDarkMode: this.settingsForm.getRawValue().allowDarkMode,
        allowPwa: this.settingsForm.getRawValue().allowPwa,
        requireEmailVerification: this.settingsForm.getRawValue().requireEmailVerification,
        maintenanceMode: this.settingsForm.getRawValue().maintenanceMode,
        announcementsEnabled: this.settingsForm.getRawValue().announcementsEnabled
      };

      await this.facade.saveSettings({
        id: 'general',
        allowForRegistering: payload.allowForRegistering ?? false,
        allowForProfilePictureChange: payload.allowForProfilePictureChange ?? false,
        allowDarkMode: payload.allowDarkMode ?? false,
        allowPwa: payload.allowPwa ?? false,
        requireEmailVerification: payload.requireEmailVerification ?? false,
        maintenanceMode: payload.maintenanceMode ?? false,
        announcementsEnabled: payload.announcementsEnabled ?? false
      });
      this.snackbarService.openSnackBar(this.translateService.get('admin.panel.settings.public.savedSuccessfully'));
    } catch (err) {
      this.logger.error('Failed to save public settings', err);
      this.snackbarService.openLongSnackBar(this.translateService.get('admin.panel.settings.public.saveFailed'));
    } finally {
      this.saving.set(false);
      this.settingsForm.enable();
    }
  }
}
