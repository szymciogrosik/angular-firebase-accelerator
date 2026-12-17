import {ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {Timestamp} from '@angular/fire/firestore';
import {firstValueFrom} from 'rxjs';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatSelectModule} from '@angular/material/select';
import {TranslatePipe} from '@ngx-translate/core';
import {Announcement, AnnouncementTargetMode} from '../../_models/announcement/announcement';
import {select_roles} from '../../_models/registration/select/select-roles';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {AnnouncementFacade} from '../../_services/announcement/announcement.facade';
import {HasUnsavedChanges} from '../../_services/guard/unsavedChangesGuard';
import {LoggerService} from '../../_services/logger/logger.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {LanguageEnum} from '../../_services/translate/language-enum';
import {DialogService} from '../../_services/util/dialog.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {DialogType} from '../../_models/dialog/dialog-type';
import {SkeletonComponent} from '../../_shared-components/skeleton/skeleton.component';
import {FormattedTextComponent} from '../../_shared-components/formatted-text/formatted-text.component';

export type EditorFormatAction = 'bold' | 'italic' | 'list' | 'link';

@Component({
  selector: 'app-admin-announcements',
  templateUrl: './admin-announcements.component.html',
  styleUrl: './admin-announcements.component.scss',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    TranslatePipe,
    SkeletonComponent,
    FormattedTextComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminAnnouncementsComponent implements HasUnsavedChanges {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly announcementFacade = inject(AnnouncementFacade);
  private readonly publicSettingsFacade = inject(PublicSettingsFacade);
  private readonly dialogService = inject(DialogService);
  private readonly snackbarService = inject(SnackbarService);
  private readonly translateService = inject(CustomTranslateService);
  private readonly logger = inject(LoggerService);

  private readonly bodyTextareaRef = viewChild<ElementRef<HTMLTextAreaElement>>('bodyTextarea');

  protected readonly roleOptions = select_roles;
  protected readonly announcementsEnabled = this.publicSettingsFacade.announcementsEnabled;
  protected readonly allAnnouncements = this.announcementFacade.allAnnouncements;
  protected readonly isLoading = this.announcementFacade.isLoading;
  protected readonly isSubmitting = signal<boolean>(false);
  protected readonly deletingId = signal<string | null>(null);
  protected readonly isPreviewMode = signal<boolean>(false);

  readonly form = this.fb.group({
    title: this.fb.control('', [
      Validators.required,
      Validators.maxLength(120),
      control => (typeof control.value === 'string' && control.value.trim().length === 0 ? {required: true} : null)
    ]),
    body: this.fb.control('', [
      Validators.required,
      Validators.maxLength(1000),
      control => (typeof control.value === 'string' && control.value.trim().length === 0 ? {required: true} : null)
    ]),
    targetMode: this.fb.control<AnnouncementTargetMode>('all', [Validators.required]),
    targetRoles: this.fb.control<string[]>([])
  });

  constructor() {
    this.form.controls.targetMode.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(mode => {
      const rolesControl = this.form.controls.targetRoles;
      if (mode === 'roles') {
        rolesControl.setValidators([Validators.required]);
      } else {
        rolesControl.clearValidators();
        rolesControl.setValue([]);
      }
      rolesControl.updateValueAndValidity();
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty && !this.isSubmitting();
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const {title, body, targetMode, targetRoles} = this.form.getRawValue();
    if (!title.trim() || !body.trim()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    try {
      await this.announcementFacade.createAnnouncement({
        title,
        body,
        targetMode,
        targetRoles
      });
      this.form.reset({
        title: '',
        body: '',
        targetMode: 'all',
        targetRoles: []
      });
      this.form.markAsPristine();
      this.form.markAsUntouched();
      this.snackbarService.success(this.translateService.get('admin.announcements.createdSuccess'));
    } catch (err) {
      this.logger.error('Failed to create announcement', err);
      this.snackbarService.error(this.translateService.get('admin.announcements.createdError'));
    } finally {
      this.isSubmitting.set(false);
    }
  }

  async onDelete(announcement: Announcement): Promise<void> {
    const id = announcement.id;
    if (!id || this.deletingId()) {
      return;
    }

    const dialogRef = this.dialogService.openConfirmDialogWithData({
      title: this.translateService.get('admin.announcements.deleteDialog.title'),
      message: this.translateService.get('admin.announcements.deleteDialog.message'),
      popupType: DialogType.WARNING,
      confirmButtonText: this.translateService.get('admin.announcements.deleteDialog.confirm'),
      cancelButtonText: this.translateService.get('admin.announcements.deleteDialog.cancel'),
      icon: 'delete_outline',
      iconColor: 'warn'
    });

    const confirmed = await firstValueFrom(dialogRef.afterClosed());
    if (!confirmed) {
      return;
    }

    this.deletingId.set(id);
    try {
      await this.announcementFacade.deleteAnnouncement(id);
      this.snackbarService.success(this.translateService.get('admin.announcements.deletedSuccess'));
    } catch (err) {
      this.logger.error('Failed to delete announcement', err);
      this.snackbarService.error(this.translateService.get('admin.announcements.deletedError'));
    } finally {
      this.deletingId.set(null);
    }
  }

  protected getTargetLabel(announcement: Announcement): string {
    if (announcement.targetMode === 'all') {
      return this.translateService.get('admin.announcements.target.all');
    }
    if (announcement.targetMode === 'no_roles') {
      return this.translateService.get('admin.announcements.target.noRoles');
    }
    const roleLabels = announcement.targetRoles.map(roleValue => {
      const match = this.roleOptions.find(opt => opt.value === roleValue);
      return match ? this.translateService.get(match.viewKey) : roleValue;
    });
    return roleLabels.join(', ');
  }

  protected applyFormat(action: EditorFormatAction): void {
    this.isPreviewMode.set(false);
    const control = this.form.controls.body;
    const current = control.value;
    const textarea = this.bodyTextareaRef()?.nativeElement;
    const start = textarea?.selectionStart ?? current.length;
    const end = textarea?.selectionEnd ?? current.length;
    const selected = current.slice(start, end);

    let replacement = '';
    let cursorOffset = 0;

    if (action === 'bold') {
      const inner = selected || this.translateService.get('admin.announcements.editor.placeholderBold');
      replacement = `**${inner}**`;
      cursorOffset = 2;
    } else if (action === 'italic') {
      const inner = selected || this.translateService.get('admin.announcements.editor.placeholderItalic');
      replacement = `*${inner}*`;
      cursorOffset = 1;
    } else if (action === 'list') {
      const inner = selected || this.translateService.get('admin.announcements.editor.placeholderList');
      const prefix = start > 0 && current[start - 1] !== '\n' ? '\n' : '';
      replacement = `${prefix}${inner
        .split('\n')
        .map(line => (line.startsWith('- ') ? line : `- ${line}`))
        .join('\n')}`;
      cursorOffset = prefix.length + 2;
    } else {
      const label = selected || this.translateService.get('admin.announcements.editor.placeholderLink');
      replacement = `[${label}](https://)`;
      cursorOffset = label.length + 3;
    }

    const nextValue = `${current.slice(0, start)}${replacement}${current.slice(end)}`.slice(0, 1000);
    control.setValue(nextValue);
    control.markAsDirty();

    if (textarea) {
      queueMicrotask(() => {
        textarea.focus();
        const pos = Math.min(start + cursorOffset, nextValue.length);
        textarea.setSelectionRange(pos, pos);
      });
    }
  }

  protected formatDate(timestamp: Timestamp | null | undefined): string {
    if (!timestamp || typeof timestamp.toDate !== 'function') {
      return '';
    }
    const locale = this.translateService.selectedLanguage() === LanguageEnum.ENGLISH ? 'en-US' : 'pl-PL';
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(timestamp.toDate());
  }
}
