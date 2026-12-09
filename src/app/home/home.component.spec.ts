import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {AuthService} from '../_services/auth/auth.service';
import {CustomTranslateService} from '../_services/translate/custom-translate.service';
import {APP_CONFIG} from '../app.config.token';
import {HomeComponent} from './home.component';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideTranslateService(),
        {
          provide: CustomTranslateService,
          useValue: {
            get: vi.fn((k: string) => k),
            getCurrentLanguage: vi.fn(() => 'pl'),
            getCurrentLanguageSignal: signal('pl'),
            selectedLanguage: signal('pl')
          }
        },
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
        },
        {
          provide: AuthService,
          useValue: {
            isLoggedIn: signal(false),
            isLoading: signal(false),
            currentUser: signal(null)
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
