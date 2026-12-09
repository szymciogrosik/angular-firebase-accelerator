import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {provideTranslateService} from '@ngx-translate/core';
import {EmbeddedBrowserPopupComponent} from './embedded-browser-popup.component';

describe('EmbeddedBrowserPopupComponent', () => {
  let component: EmbeddedBrowserPopupComponent;
  let fixture: ComponentFixture<EmbeddedBrowserPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmbeddedBrowserPopupComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {provide: MatDialogRef, useValue: {close: vi.fn()}},
        {provide: MAT_DIALOG_DATA, useValue: {url: 'https://example.com'}}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EmbeddedBrowserPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
