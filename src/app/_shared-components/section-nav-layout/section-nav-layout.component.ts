import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {NavigationEnd, Router, RouterLink, RouterLinkActive} from '@angular/router';
import {filter, map, startWith} from 'rxjs/operators';
import {TranslatePipe} from '@ngx-translate/core';
import {MatIconModule} from '@angular/material/icon';

export interface SectionNavItem {
  readonly id: string;
  readonly labelKey: string;
  readonly icon?: string;
  readonly route?: string;
  readonly children?: ReadonlyArray<SectionNavItem>;
}

@Component({
  selector: 'app-section-nav-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    MatIconModule
  ],
  templateUrl: './section-nav-layout.component.html',
  styleUrl: './section-nav-layout.component.scss'
})
export class SectionNavLayoutComponent {
  readonly navTree = input.required<ReadonlyArray<SectionNavItem>>();
  readonly navTitleKey = input<string>('admin.panel.nav.title');
  readonly menuLabelKey = input<string>('admin.panel.nav.menu');
  readonly closeLabelKey = input<string>('admin.panel.nav.close');
  readonly activeItemId = input<string | null>(null);

  readonly itemSelected = output<string>();

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  protected readonly desktopPopoverOpen = signal(false);
  protected readonly mobileNavRendered = signal(false);
  protected readonly mobileNavOpen = signal(false);
  protected readonly isDraggingSheet = signal(false);
  protected readonly sheetDragY = signal(0);
  protected readonly expandedOverrides = signal<Record<string, boolean>>({});

  private dragStartY: number | null = null;
  private closeTimerId: ReturnType<typeof setTimeout> | null = null;
  private readonly closeAnimationMs = 240;
  private readonly dragDismissThresholdPx = 80;
  private readonly mobileBreakpointPx = 768;

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects),
      startWith(this.router.url)
    ),
    {initialValue: this.router.url}
  );

  protected readonly activePath = computed<ReadonlyArray<SectionNavItem>>(() => {
    const manualId = this.activeItemId();
    if (manualId !== null) {
      return this.findPathById(this.navTree(), manualId) ?? [];
    }
    const url = this.currentUrl().split('?')[0];
    return this.findPathByUrl(this.navTree(), url) ?? [];
  });

  protected readonly activeLeaf = computed<SectionNavItem | null>(() => {
    const path = this.activePath();
    return path.length > 0 ? path[path.length - 1] : null;
  });

  protected readonly activeParents = computed<ReadonlyArray<SectionNavItem>>(() => {
    const path = this.activePath();
    return path.length > 1 ? path.slice(0, -1) : [];
  });

  protected readonly isAnyMenuOpen = computed(() => this.desktopPopoverOpen() || this.mobileNavOpen());

  protected readonly sheetTransform = computed<string | null>(() => {
    const y = this.sheetDragY();
    if (this.isDraggingSheet() && y > 0) {
      return `translateY(${y}px)`;
    }
    return null;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.closeTimerId !== null) {
        clearTimeout(this.closeTimerId);
        this.closeTimerId = null;
      }
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.desktopPopoverOpen()) {
      this.desktopPopoverOpen.set(false);
    }
    if (this.mobileNavOpen()) {
      this.closeMobileNav();
    }
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.desktopPopoverOpen()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.querySelector('.section-nav-selector-wrap')?.contains(target)) {
      this.desktopPopoverOpen.set(false);
    }
  }

  protected toggleMenu(): void {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < this.mobileBreakpointPx;
    if (isMobile) {
      if (this.mobileNavOpen()) {
        this.closeMobileNav();
      } else {
        this.openMobileNav();
      }
    } else {
      this.desktopPopoverOpen.update(open => !open);
    }
  }

  protected isExpanded(id: string): boolean {
    const override = this.expandedOverrides()[id];
    if (override !== undefined) {
      return override;
    }
    return this.activeParents().some(parent => parent.id === id);
  }

  protected toggleNode(id: string): void {
    const currentlyExpanded = this.isExpanded(id);
    this.expandedOverrides.update(current => ({
      ...current,
      [id]: !currentlyExpanded
    }));
  }

  protected isBranchActive(node: SectionNavItem): boolean {
    return this.activePath().some(item => item.id === node.id);
  }

  protected isLeafActive(node: SectionNavItem): boolean {
    return this.activeLeaf()?.id === node.id;
  }

  protected onSelectItem(node: SectionNavItem): void {
    this.itemSelected.emit(node.id);
    this.desktopPopoverOpen.set(false);
    if (this.mobileNavOpen()) {
      this.closeMobileNav();
    }
  }

  protected openMobileNav(): void {
    if (this.closeTimerId !== null) {
      clearTimeout(this.closeTimerId);
      this.closeTimerId = null;
    }
    this.sheetDragY.set(0);
    this.isDraggingSheet.set(false);
    this.mobileNavRendered.set(true);

    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => this.mobileNavOpen.set(true));
    } else {
      this.mobileNavOpen.set(true);
    }
  }

  protected closeMobileNav(): void {
    this.isDraggingSheet.set(false);
    this.sheetDragY.set(0);
    this.mobileNavOpen.set(false);

    if (this.closeTimerId !== null) {
      clearTimeout(this.closeTimerId);
    }
    this.closeTimerId = setTimeout(() => {
      this.mobileNavRendered.set(false);
      this.closeTimerId = null;
    }, this.closeAnimationMs);
  }

  protected onSheetPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) {
      return;
    }
    this.dragStartY = event.clientY;
    this.isDraggingSheet.set(true);
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  }

  protected onSheetPointerMove(event: PointerEvent): void {
    if (!this.isDraggingSheet() || this.dragStartY === null) {
      return;
    }
    const deltaY = Math.max(0, event.clientY - this.dragStartY);
    this.sheetDragY.set(deltaY);
  }

  protected onSheetPointerUp(): void {
    if (!this.isDraggingSheet()) {
      return;
    }
    const draggedDistance = this.sheetDragY();
    this.dragStartY = null;
    this.isDraggingSheet.set(false);

    if (draggedDistance > this.dragDismissThresholdPx) {
      this.closeMobileNav();
    } else {
      this.sheetDragY.set(0);
    }
  }

  private findPathByUrl(
    nodes: ReadonlyArray<SectionNavItem>,
    url: string,
    trail: ReadonlyArray<SectionNavItem> = []
  ): SectionNavItem[] | null {
    for (const node of nodes) {
      if (node.route && url.startsWith(node.route)) {
        return [...trail, node];
      }
      if (node.children) {
        const found = this.findPathByUrl(node.children, url, [...trail, node]);
        if (found) {
          return found;
        }
      }
    }
    return null;
  }

  private findPathById(
    nodes: ReadonlyArray<SectionNavItem>,
    targetId: string,
    trail: ReadonlyArray<SectionNavItem> = []
  ): SectionNavItem[] | null {
    for (const node of nodes) {
      if (node.id === targetId) {
        return [...trail, node];
      }
      if (node.children) {
        const found = this.findPathById(node.children, targetId, [...trail, node]);
        if (found) {
          return found;
        }
      }
    }
    return null;
  }
}
