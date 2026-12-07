import {NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, HostListener, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {filter, map, startWith} from 'rxjs/operators';
import {TranslatePipe} from '@ngx-translate/core';
import {MatCardModule} from '@angular/material/card';
import {MatIconModule} from '@angular/material/icon';
import {AuthService} from '../_services/auth/auth.service';
import {APP_CONFIG} from '../app.config.token';
import {AccessRole} from '../_models/user/access-role';
import {RedirectionEnum} from '../../utils/redirection.enum';

export interface AdminNavItem {
  readonly id: string;
  readonly labelKey: string;
  readonly icon?: string;
  readonly route?: string;
  readonly roles?: ReadonlyArray<AccessRole>;
  readonly children?: ReadonlyArray<AdminNavItem>;
}

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TranslatePipe,
    MatCardModule,
    MatIconModule
  ],
})
export class AdminComponent {
  protected readonly environment = inject(APP_CONFIG);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly loggedUserName = computed(() => this.authService.currentUser()?.firstName ?? '');

  protected readonly mobileNavOpen = signal(false);
  protected readonly expandedOverrides = signal<Record<string, boolean>>({});

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects),
      startWith(this.router.url)
    ),
    {initialValue: this.router.url}
  );

  private readonly adminBaseRoute = `${RedirectionEnum.SEP}${RedirectionEnum.ADMIN}${RedirectionEnum.SEP}`;

  private readonly rawNavTree: ReadonlyArray<AdminNavItem> = [
    {
      id: 'settings',
      labelKey: 'admin.panel.tab.header.settings',
      icon: 'settings',
      roles: [AccessRole.ADMIN_CORE_SETTINGS],
      children: [
        {
          id: 'global-settings',
          labelKey: 'admin.panel.tab.header.settings.global',
          roles: [AccessRole.ADMIN_CORE_SETTINGS],
          children: [
            {
              id: 'users',
              labelKey: 'admin.panel.tab.header.settings.users',
              icon: 'group',
              route: `${this.adminBaseRoute}${RedirectionEnum.ADMIN_SETTINGS_GLOBAL_USERS}`,
              roles: [AccessRole.ADMIN_CORE_SETTINGS]
            },
            {
              id: 'public-settings',
              labelKey: 'admin.panel.tab.header.settings.public',
              icon: 'tune',
              route: `${this.adminBaseRoute}${RedirectionEnum.ADMIN_SETTINGS_GLOBAL_PUBLIC}`,
              roles: [AccessRole.ADMIN_CORE_SETTINGS]
            }
          ]
        }
      ]
    }
  ];

  protected readonly navTree = computed<ReadonlyArray<AdminNavItem>>(() => {
    const userRoles = this.authService.currentUser()?.roles ?? [];
    return this.filterTreeByAccess(this.rawNavTree, userRoles);
  });

  protected readonly activePath = computed<ReadonlyArray<AdminNavItem>>(() => {
    const url = this.currentUrl().split('?')[0];
    return this.findPathByUrl(this.navTree(), url) ?? [];
  });

  protected readonly activeLeaf = computed<AdminNavItem | null>(() => {
    const path = this.activePath();
    return path.length > 0 ? path[path.length - 1] : null;
  });

  protected readonly activeParents = computed<ReadonlyArray<AdminNavItem>>(() => {
    const path = this.activePath();
    return path.length > 1 ? path.slice(0, -1) : [];
  });

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.mobileNavOpen()) {
      this.closeMobileNav();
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

  protected isBranchActive(node: AdminNavItem): boolean {
    const activeIds = new Set(this.activePath().map(item => item.id));
    return activeIds.has(node.id);
  }

  protected openMobileNav(): void {
    this.mobileNavOpen.set(true);
  }

  protected closeMobileNav(): void {
    this.mobileNavOpen.set(false);
  }

  private filterTreeByAccess(
    nodes: ReadonlyArray<AdminNavItem>,
    userRoles: ReadonlyArray<AccessRole>
  ): AdminNavItem[] {
    const result: AdminNavItem[] = [];
    for (const node of nodes) {
      const hasRole = !node.roles || node.roles.some(role => userRoles.includes(role));
      if (!hasRole) {
        continue;
      }
      if (node.children) {
        const filteredChildren = this.filterTreeByAccess(node.children, userRoles);
        if (filteredChildren.length > 0) {
          result.push({...node, children: filteredChildren});
        }
      } else {
        result.push(node);
      }
    }
    return result;
  }

  private findPathByUrl(
    nodes: ReadonlyArray<AdminNavItem>,
    url: string,
    trail: ReadonlyArray<AdminNavItem> = []
  ): AdminNavItem[] | null {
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
}
