import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideZonelessChangeDetection, signal} from '@angular/core';
import {provideTranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';
import {Timestamp} from '@angular/fire/firestore';
import {AdminAnnouncementsComponent} from './admin-announcements.component';
import {AnnouncementFacade} from '../../_services/announcement/announcement.facade';
import {PublicSettingsFacade} from '../../_database/settings/public-settings.facade';
import {DialogService} from '../../_services/util/dialog.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {LoggerService} from '../../_services/logger/logger.service';
import {LanguageEnum} from '../../_services/translate/language-enum';
import {AdminAnnouncementItem, Announcement} from '../../_models/announcement/announcement';
import {AccessRole} from '../../_models/user/access-role';

describe('AdminAnnouncementsComponent', () => {
  let fixture: ComponentFixture<AdminAnnouncementsComponent>;
  let component: AdminAnnouncementsComponent;
  let announcementsEnabledSig: ReturnType<typeof signal<boolean>>;
  let allAnnouncementsSig: ReturnType<typeof signal<readonly AdminAnnouncementItem[]>>;
  let facadeMock: {
    allAnnouncements: ReturnType<typeof signal<readonly AdminAnnouncementItem[]>>;
    isLoading: ReturnType<typeof signal<boolean>>;
    createAnnouncement: ReturnType<typeof vi.fn>;
    deleteAnnouncement: ReturnType<typeof vi.fn>;
  };
  let dialogServiceMock: {openConfirmDialogWithData: ReturnType<typeof vi.fn>};
  let snackbarMock: {success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    announcementsEnabledSig = signal(false);
    allAnnouncementsSig = signal<readonly AdminAnnouncementItem[]>([]);
    facadeMock = {
      allAnnouncements: allAnnouncementsSig,
      isLoading: signal(false),
      createAnnouncement: vi.fn().mockResolvedValue(undefined),
      deleteAnnouncement: vi.fn().mockResolvedValue(undefined)
    };
    dialogServiceMock = {
      openConfirmDialogWithData: vi.fn(() => ({afterClosed: () => of(true)}))
    };
    snackbarMock = {
      success: vi.fn(),
      error: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [AdminAnnouncementsComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: AnnouncementFacade, useValue: facadeMock},
        {provide: PublicSettingsFacade, useValue: {announcementsEnabled: announcementsEnabledSig}},
        {provide: DialogService, useValue: dialogServiceMock},
        {provide: SnackbarService, useValue: snackbarMock},
        {
          provide: CustomTranslateService,
          useValue: {
            get: (key: string) => key,
            selectedLanguage: signal(LanguageEnum.POLISH)
          }
        },
        {provide: LoggerService, useValue: {error: vi.fn()}}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminAnnouncementsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows disabled banner when announcementsEnabled is false and hides when true', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="announcements-disabled-banner"]')).not.toBeNull();

    announcementsEnabledSig.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="announcements-disabled-banner"]')).toBeNull();
  });

  it('validates form, conditional targetRoles, and tracks hasUnsavedChanges()', () => {
    expect(component.form.invalid).toBe(true);
    expect(component.hasUnsavedChanges()).toBe(false);

    component.form.controls.title.setValue('Maintenance');
    component.form.controls.title.markAsDirty();
    component.form.controls.body.setValue('Tonight at 22:00');
    expect(component.form.valid).toBe(true);
    expect(component.hasUnsavedChanges()).toBe(true);

    component.form.controls.targetMode.setValue('roles');
    expect(component.form.controls.targetRoles.invalid).toBe(true);

    component.form.controls.targetRoles.setValue([AccessRole.ADMIN_CORE_SETTINGS]);
    expect(component.form.valid).toBe(true);

    component.form.controls.title.setValue('   ');
    component.form.controls.body.setValue('   ');
    expect(component.form.controls.title.invalid).toBe(true);
    expect(component.form.controls.body.invalid).toBe(true);
  });

  it('submits valid announcement and resets form', async () => {
    component.form.controls.title.setValue('Update');
    component.form.controls.body.setValue('New features available');
    await component.onSubmit();

    expect(facadeMock.createAnnouncement).toHaveBeenCalledWith({
      title: 'Update',
      body: 'New features available',
      targetMode: 'all',
      targetRoles: []
    });
    expect(snackbarMock.success).toHaveBeenCalled();
    expect(component.hasUnsavedChanges()).toBe(false);
  });

  it('deletes announcement after confirmation dialog', async () => {
    const item: Announcement = {
      id: 'ann-1',
      title: 'Hello',
      body: 'World',
      targetMode: 'all',
      targetRoles: [],
      createdAt: Timestamp.now()
    };
    await component.onDelete(item);

    expect(dialogServiceMock.openConfirmDialogWithData).toHaveBeenCalled();
    expect(facadeMock.deleteAnnouncement).toHaveBeenCalledWith('ann-1');
    expect(snackbarMock.success).toHaveBeenCalled();
  });

  it('displays author name in history list when createdByName is present and supports editor formatting & preview', () => {
    allAnnouncementsSig.set([
      {
        id: 'ann-2',
        title: 'Notice',
        body: 'Details **bold**',
        targetMode: 'all',
        targetRoles: [],
        createdAt: Timestamp.now(),
        createdByName: 'Admin Local (admin@local.test)'
      }
    ]);
    fixture.detectChanges();

    const authorEl = fixture.nativeElement.querySelector('[data-testid="announcement-history-author"]');
    expect(authorEl?.textContent).toContain('Admin Local (admin@local.test)');

    const boldBtn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="editor-bold-btn"]');
    boldBtn.click();
    fixture.detectChanges();
    expect(component.form.controls.body.value).toContain('**');

    const previewBtn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="editor-mode-preview"]');
    previewBtn.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="announcement-editor-preview"]')).not.toBeNull();
  });
});
