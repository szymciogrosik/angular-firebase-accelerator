import {ComponentFixture, TestBed} from '@angular/core/testing';
import {CookieConsentComponent} from './cookie-consent.component';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';

describe('CookieConsentComponent', () => {
  let component: CookieConsentComponent;
  let fixture: ComponentFixture<CookieConsentComponent>;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [CookieConsentComponent],
      providers: [provideRouter([]), provideTranslateService()]
    }).compileComponents();

    fixture = TestBed.createComponent(CookieConsentComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show banner after delay if consent has not been given', () => {
    vi.useFakeTimers();
    try {
      component.ngOnInit();
      expect(component.visible()).toBe(false);

      vi.advanceTimersByTime(850);
      expect(component.visible()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should not show banner if consent was already given in localStorage', () => {
    vi.useFakeTimers();
    try {
      localStorage.setItem('cookie_consent', 'essential');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [CookieConsentComponent],
        providers: [provideRouter([]), provideTranslateService()]
      });
      const freshFixture = TestBed.createComponent(CookieConsentComponent);
      const freshComponent = freshFixture.componentInstance;
      freshComponent.ngOnInit();

      vi.advanceTimersByTime(850);
      expect(freshComponent.visible()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should save consent to localStorage and hide banner when accepted', () => {
    component.visible.set(true);
    component.accept();

    expect(localStorage.getItem('cookie_consent')).toBe('all');
    expect(component.visible()).toBe(false);
  });

  it('should save essential consent to localStorage and hide banner when rejected', () => {
    component.visible.set(true);
    component.reject();

    expect(localStorage.getItem('cookie_consent')).toBe('essential');
    expect(component.visible()).toBe(false);
  });
});
