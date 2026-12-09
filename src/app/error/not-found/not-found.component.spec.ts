import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {NotFoundComponent} from './not-found.component';

describe('NotFoundComponent', () => {
  let fixture: ComponentFixture<NotFoundComponent>;
  let component: NotFoundComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotFoundComponent],
      providers: [provideRouter([]), provideTranslateService()]
    }).compileComponents();

    fixture = TestBed.createComponent(NotFoundComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render brand logo, translated title/message, and home link', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('app-brand-icon.brand-logo')).toBeTruthy();
    expect(el.textContent).toContain('error.notFound.title');
    expect(el.textContent).toContain('error.notFound.message');

    const homeLink = el.querySelector('a[href="/"]');
    expect(homeLink).not.toBeNull();
  });
});
