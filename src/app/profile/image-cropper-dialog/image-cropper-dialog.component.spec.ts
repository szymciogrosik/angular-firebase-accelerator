import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {UserDbService} from '../../_database/auth/user-db-service.service';
import {AuthService} from '../../_services/auth/auth.service';
import {StorageService} from '../../_services/storage/storage.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ImageCropperDialogComponent} from './image-cropper-dialog.component';

describe('ImageCropperDialogComponent', () => {
  let component: ImageCropperDialogComponent;
  let fixture: ComponentFixture<ImageCropperDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImageCropperDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: MatDialogRef, useValue: {close: vi.fn()}},
        {provide: MAT_DIALOG_DATA, useValue: {imageChangedEvent: null, userId: 'u1', userDocId: 'u1'}},
        {provide: StorageService, useValue: {uploadAvatar: vi.fn()}},
        {provide: UserDbService, useValue: {update: vi.fn()}},
        {provide: AuthService, useValue: {updateLocalUser: vi.fn()}},
        {
          provide: SnackbarService,
          useValue: {success: vi.fn(), error: vi.fn(), openSnackBar: vi.fn(), openLongSnackBar: vi.fn()}
        },
        {provide: CustomTranslateService, useValue: {get: vi.fn((k: string) => k)}}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ImageCropperDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
