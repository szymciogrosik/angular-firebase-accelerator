import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { MaintenanceComponent } from './maintenance.component';

describe('MaintenanceComponent', () => {
  let component: MaintenanceComponent;
  let fixture: ComponentFixture<MaintenanceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaintenanceComponent],
      providers: [provideTranslateService()]
    }).compileComponents();

    fixture = TestBed.createComponent(MaintenanceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render engineering icon and translated title and message', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('mat-icon.status-icon')?.textContent?.trim()).toBe('engineering');
    expect(el.textContent).toContain('maintenance.title');
    expect(el.textContent).toContain('maintenance.message');
  });
});
