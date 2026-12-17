import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {TranslatePipe} from '@ngx-translate/core';
import {MatCardModule} from '@angular/material/card';
import {AuthService} from '../_services/auth/auth.service';
import {APP_CONFIG} from '../app.config.token';
import {AccessRole} from '../_models/user/access-role';
import {RedirectionEnum} from '../../utils/redirection.enum';
import {
  SectionNavItem,
  SectionNavLayoutComponent
} from '../_shared-components/section-nav-layout/section-nav-layout.component';

export interface AdminNavItem extends SectionNavItem {
  readonly roles?: ReadonlyArray<AccessRole>;
  readonly children?: ReadonlyArray<AdminNavItem>;
}

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.scss',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, TranslatePipe, MatCardModule, SectionNavLayoutComponent]
})
export class AdminComponent {
  protected readonly environment = inject(APP_CONFIG);
  private readonly authService = inject(AuthService);

  protected readonly loggedUserName = computed(() => this.authService.currentUser()?.firstName ?? '');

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
    },
    {
      id: 'announcements',
      labelKey: 'admin.panel.tab.header.announcements',
      icon: 'notifications_none',
      route: `${this.adminBaseRoute}${RedirectionEnum.ADMIN_ANNOUNCEMENTS}`,
      roles: [AccessRole.ADMIN_ANNOUNCEMENTS_MANAGEMENT]
    }
  ];

  protected readonly navTree = computed<ReadonlyArray<AdminNavItem>>(() => {
    const userRoles = this.authService.currentUser()?.roles ?? [];
    return this.filterTreeByAccess(this.rawNavTree, userRoles);
  });

  private filterTreeByAccess(nodes: ReadonlyArray<AdminNavItem>, userRoles: ReadonlyArray<AccessRole>): AdminNavItem[] {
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
}
