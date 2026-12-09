import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ChangeEmailDialogComponent} from './change-email-dialog.component';

describe('ChangeEmailDialogComponent', () => {
  let component: ChangeEmailDialogComponent;
  let fixture: ComponentFixture<ChangeEmailDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChangeEmailDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: MatDialogRef, useValue: {close: vi.fn(), addPanelClass: vi.fn(), removePanelClass: vi.fn()}},
        {provide: MAT_DIALOG_DATA, useValue: {currentEmail: 'old@local.test'}},
        {provide: MatDialog, useValue: {open: vi.fn()}},
        {provide: AuthService, useValue: {updateAuthEmail: vi.fn().mockResolvedValue(undefined)}},
        {
          provide: SnackbarService,
          useValue: {success: vi.fn(), error: vi.fn(), openSnackBar: vi.fn(), openLongSnackBar: vi.fn()}
        },
        {provide: CustomTranslateService, useValue: {get: vi.fn((k: string) => k)}}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ChangeEmailDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
