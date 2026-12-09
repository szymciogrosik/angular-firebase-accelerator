import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {SnackbarService} from '../../_services/util/snackbar.service';
import {ChangePasswordDialogComponent} from './change-password-dialog.component';

describe('ChangePasswordDialogComponent', () => {
  let component: ChangePasswordDialogComponent;
  let fixture: ComponentFixture<ChangePasswordDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChangePasswordDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: MatDialogRef, useValue: {close: vi.fn(), addPanelClass: vi.fn(), removePanelClass: vi.fn()}},
        {provide: MatDialog, useValue: {open: vi.fn()}},
        {provide: AuthService, useValue: {updateAuthPassword: vi.fn().mockResolvedValue(undefined)}},
        {
          provide: SnackbarService,
          useValue: {success: vi.fn(), error: vi.fn(), openSnackBar: vi.fn(), openLongSnackBar: vi.fn()}
        },
        {provide: CustomTranslateService, useValue: {get: vi.fn((k: string) => k)}}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ChangePasswordDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
