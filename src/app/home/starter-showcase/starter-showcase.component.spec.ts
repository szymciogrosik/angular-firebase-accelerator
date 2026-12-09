import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {AuthService} from '../../_services/auth/auth.service';
import {CustomTranslateService} from '../../_services/translate/custom-translate.service';
import {StarterShowcaseComponent} from './starter-showcase.component';

describe('StarterShowcaseComponent', () => {
  let component: StarterShowcaseComponent;
  let fixture: ComponentFixture<StarterShowcaseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StarterShowcaseComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideTranslateService(),
        {
          provide: AuthService,
          useValue: {
            isLoggedIn: signal(false),
            isLoading: signal(false),
            currentUser: signal(null)
          }
        },
        {
          provide: CustomTranslateService,
          useValue: {
            get: vi.fn((k: string) => k),
            selectedLanguage: signal('pl')
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StarterShowcaseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
