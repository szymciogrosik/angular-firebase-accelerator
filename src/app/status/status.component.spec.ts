import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideTranslateService} from '@ngx-translate/core';
import {APP_CONFIG} from '../app.config.token';
import {LoggerService} from '../_services/logger/logger.service';
import {StatusComponent} from './status.component';

describe('StatusComponent', () => {
  let component: StatusComponent;
  let fixture: ComponentFixture<StatusComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        {provide: LoggerService, useValue: {error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn()}},
        {
          provide: APP_CONFIG,
          useValue: {
            production: false,
            buildVersion: '1.0.0',
            default_language: 'pl',
            selected_language_key: 'Language',
            firebase: {
              apiKey: '',
              authDomain: '',
              projectId: '',
              messagingSenderId: '',
              appId: '',
              measurementId: ''
            },
            cloudinary: {cloudName: '', uploadPreset: ''}
          }
        }
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(StatusComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and show skeleton while loading', () => {
    expect(component).toBeTruthy();
    expect(component.lastDeployTime()).toBeUndefined();
    expect(fixture.nativeElement.querySelector('app-skeleton')).toBeTruthy();
  });

  it('should hide skeleton and show fallback when status.json fails to load', () => {
    const req = httpMock.expectOne(r => r.url.includes('status/status.json'));
    req.flush('Not Found', {status: 404, statusText: 'Not Found'});
    fixture.detectChanges();

    expect(component.lastDeployTime()).toBeNull();
    expect(fixture.nativeElement.querySelector('app-skeleton')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('-');
  });
});
