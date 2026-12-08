import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { NetworkStatusService } from '../../_services/util/network-status.service';
import { OfflineBannerComponent } from './offline-banner.component';

describe('OfflineBannerComponent', () => {
  let fixture: ComponentFixture<OfflineBannerComponent>;
  let component: OfflineBannerComponent;
  let isOnlineSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    isOnlineSignal = signal<boolean>(true);

    await TestBed.configureTestingModule({
      imports: [OfflineBannerComponent],
      providers: [
        provideTranslateService(),
        {
          provide: NetworkStatusService,
          useValue: { isOnline: isOnlineSignal }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OfflineBannerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and stay hidden when online', () => {
    expect(component).toBeTruthy();
    expect(component.visible()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });

  it('should display the banner when offline', () => {
    isOnlineSignal.set(false);
    fixture.detectChanges();

    expect(component.visible()).toBe(true);
    const banner = fixture.nativeElement.querySelector('[role="status"]');
    expect(banner).not.toBeNull();
    expect(banner.textContent).toContain('network.offlineBanner');
  });

  it('should hide when dismissed and reset dismissed state upon returning online', () => {
    isOnlineSignal.set(false);
    fixture.detectChanges();
    expect(component.visible()).toBe(true);

    component.dismiss();
    fixture.detectChanges();
    expect(component.visible()).toBe(false);
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();

    isOnlineSignal.set(true);
    TestBed.flushEffects();
    fixture.detectChanges();
    expect(component.dismissed()).toBe(false);

    isOnlineSignal.set(false);
    fixture.detectChanges();
    expect(component.visible()).toBe(true);
  });
});
