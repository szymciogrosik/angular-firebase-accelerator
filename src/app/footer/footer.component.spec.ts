import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {APP_CONFIG} from '../app.config.token';
import {AnalyticsConsentService} from '../_services/util/analytics-consent.service';
import {FooterComponent} from './footer.component';

describe('FooterComponent', () => {
  let component: FooterComponent;
  let fixture: ComponentFixture<FooterComponent>;
  let analyticsConsentMock: {openPreferences: ReturnType<typeof vi.fn>};

  beforeEach(async () => {
    analyticsConsentMock = {openPreferences: vi.fn()};

    await TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideTranslateService(),
        {provide: AnalyticsConsentService, useValue: analyticsConsentMock},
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
            cloudinary: {cloudName: '', uploadPreset: ''},
            socialLinks: {
              instagram: 'https://www.instagram.com/szymciogrosik/',
              github: 'https://github.com/szymciogrosik'
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FooterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and read socialLinks from APP_CONFIG', () => {
    expect(component).toBeTruthy();
    expect(component['socialLinks'].github).toBe('https://github.com/szymciogrosik');
    expect(component['socialLinks'].facebook).toBeUndefined();
  });

  it('should open cookie preferences when openCookieSettings is called', () => {
    component['openCookieSettings']();
    expect(analyticsConsentMock.openPreferences).toHaveBeenCalledTimes(1);
  });

  it('should open external links with noopener,noreferrer', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    component['openLink']('https://github.com/szymciogrosik');
    expect(openSpy).toHaveBeenCalledWith('https://github.com/szymciogrosik', '_blank', 'noopener,noreferrer');
    openSpy.mockRestore();
  });
});
