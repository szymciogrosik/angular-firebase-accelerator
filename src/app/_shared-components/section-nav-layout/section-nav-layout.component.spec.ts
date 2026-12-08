import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {provideTranslateService} from '@ngx-translate/core';
import {SectionNavItem, SectionNavLayoutComponent} from './section-nav-layout.component';

describe('SectionNavLayoutComponent', () => {
  const sampleTree: ReadonlyArray<SectionNavItem> = [
    {id: 'details', labelKey: 'profile.tab.details', icon: 'person'},
    {id: 'roles', labelKey: 'profile.tab.roles', icon: 'verified_user'}
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SectionNavLayoutComponent],
      providers: [provideRouter([]), provideTranslateService()]
    }).compileComponents();
  });

  it('should emit itemSelected and close desktop popover and mobile sheet on selection', () => {
    const fixture = TestBed.createComponent(SectionNavLayoutComponent);
    fixture.componentRef.setInput('navTree', sampleTree);
    fixture.componentRef.setInput('activeItemId', 'details');
    fixture.detectChanges();

    const selectedSpy = vi.fn();
    fixture.componentInstance.itemSelected.subscribe(selectedSpy);

    const internal = fixture.componentInstance as unknown as {
      desktopPopoverOpen: {
        (): boolean;
        set: (v: boolean) => void;
      };
      mobileNavRendered: () => boolean;
      mobileNavOpen: () => boolean;
      openMobileNav: () => void;
      onSelectItem: (node: SectionNavItem) => void;
    };

    internal.desktopPopoverOpen.set(true);
    internal.openMobileNav();
    expect(internal.mobileNavRendered()).toBe(true);

    internal.onSelectItem(sampleTree[1]);
    expect(selectedSpy).toHaveBeenCalledWith('roles');
    expect(internal.desktopPopoverOpen()).toBe(false);
    expect(internal.mobileNavOpen()).toBe(false);
  });

  it('should close mobile sheet when dragged down past threshold', () => {
    const fixture = TestBed.createComponent(SectionNavLayoutComponent);
    fixture.componentRef.setInput('navTree', sampleTree);
    fixture.componentRef.setInput('activeItemId', 'details');
    fixture.detectChanges();

    const internal = fixture.componentInstance as unknown as {
      mobileNavOpen: {
        (): boolean;
        set: (v: boolean) => void;
      };
      onSheetPointerDown: (e: PointerEvent) => void;
      onSheetPointerMove: (e: PointerEvent) => void;
      onSheetPointerUp: () => void;
    };

    internal.mobileNavOpen.set(true);
    internal.onSheetPointerDown({
      button: 0,
      pointerType: 'touch',
      clientY: 100,
      target: null,
      currentTarget: null
    } as unknown as PointerEvent);
    internal.onSheetPointerMove({clientY: 220} as unknown as PointerEvent);
    internal.onSheetPointerUp();

    expect(internal.mobileNavOpen()).toBe(false);
  });
});
