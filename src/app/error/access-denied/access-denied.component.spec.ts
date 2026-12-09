import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {AccessDeniedComponent} from './access-denied.component';

describe('AccessDeniedComponent', () => {
  let component: AccessDeniedComponent;
  let fixture: ComponentFixture<AccessDeniedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccessDeniedComponent],
      providers: [provideRouter([]), provideTranslateService()]
    }).compileComponents();

    fixture = TestBed.createComponent(AccessDeniedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render brand logo, translated title/message, and home link', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-brand-icon.brand-logo')).toBeTruthy();
    expect(el.textContent).toContain('error.accessDenied.title');
    expect(el.textContent).toContain('error.accessDenied.message');
    const link = el.querySelector('a[href="/"]');
    expect(link).toBeTruthy();
  });
});
