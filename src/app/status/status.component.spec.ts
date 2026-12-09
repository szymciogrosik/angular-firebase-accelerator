import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {provideZonelessChangeDetection} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideTranslateService} from '@ngx-translate/core';
import {APP_CONFIG} from '../app.config.token';
import {StatusComponent} from './status.component';

describe('StatusComponent', () => {
  let component: StatusComponent;
  let fixture: ComponentFixture<StatusComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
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

    fixture = TestBed.createComponent(StatusComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
