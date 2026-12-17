import {Routes} from '@angular/router';
import {RedirectionEnum} from '../utils/redirection.enum';
import {authenticatedGuard} from './_services/guard/authenticatedGuard';
import {adminPageGuard} from './_services/guard/adminPageGuard';
import {adminRoleGuard} from './_services/guard/adminRoleGuard';
import {guestGuard} from './_services/guard/guestGuard';
import {emailVerifiedGuard} from './_services/guard/emailVerifiedGuard';
import {unsavedChangesGuard} from './_services/guard/unsavedChangesGuard';
import {AccessRole} from './_models/user/access-role';

export const appRoutes: Routes = [
  {
    path: RedirectionEnum.HOME,
    title: 'page.title',
    data: {description: 'page.descriptions.home'},
    loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
  },
  {
    path: RedirectionEnum.STATUS,
    title: 'page.titles.status',
    data: {description: 'page.descriptions.status'},
    loadComponent: () => import('./status/status.component').then(m => m.StatusComponent)
  },
  {
    path: RedirectionEnum.LOGIN,
    title: 'page.titles.login',
    data: {description: 'page.descriptions.login'},
    canActivate: [guestGuard],
    loadComponent: () => import('./login/login.component').then(m => m.LoginComponent)
  },
  {
    path: RedirectionEnum.ADMIN,
    title: 'page.titles.admin',
    loadComponent: () => import('./admin/admin.component').then(m => m.AdminComponent),
    canActivate: [authenticatedGuard, emailVerifiedGuard, adminPageGuard],
    children: [
      {
        path: RedirectionEnum.ADMIN_SETTINGS_GLOBAL_USERS,
        title: 'page.titles.adminUsers',
        loadComponent: () =>
          import('./admin/settings/global-settings/users/users.component').then(m => m.UsersComponent),
        canActivate: [adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS])]
      },
      {
        path: RedirectionEnum.ADMIN_SETTINGS_GLOBAL_PUBLIC,
        title: 'page.titles.adminSettings',
        loadComponent: () =>
          import('./admin/settings/global-settings/public-settings/public-settings.component').then(
            m => m.PublicSettingsComponent
          ),
        canActivate: [adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS])]
      },
      {
        path: RedirectionEnum.ADMIN_ANNOUNCEMENTS,
        title: 'page.titles.adminAnnouncements',
        canActivate: [adminRoleGuard([AccessRole.ADMIN_ANNOUNCEMENTS_MANAGEMENT])],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./admin/announcements/admin-announcements.component').then(m => m.AdminAnnouncementsComponent)
      },
      {
        path: RedirectionEnum.HOME,
        pathMatch: 'full',
        redirectTo: RedirectionEnum.ADMIN_SETTINGS_GLOBAL_USERS
      },
      {
        path: '**',
        redirectTo: RedirectionEnum.ADMIN_SETTINGS_GLOBAL_USERS
      }
    ]
  },
  {
    path: RedirectionEnum.PROFILE,
    title: 'page.titles.profile',
    loadComponent: () => import('./profile/profile.component').then(m => m.ProfileComponent),
    canActivate: [authenticatedGuard],
    children: [
      {
        path: RedirectionEnum.PROFILE_DETAILS,
        title: 'page.titles.profile',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./profile/profile-details/profile-details.component').then(m => m.ProfileDetailsComponent)
      },
      {
        path: RedirectionEnum.PROFILE_ROLES,
        title: 'page.titles.profileRoles',
        loadComponent: () =>
          import('./profile/profile-roles/profile-roles.component').then(m => m.ProfileRolesComponent)
      },
      {
        path: RedirectionEnum.HOME,
        pathMatch: 'full',
        redirectTo: RedirectionEnum.PROFILE_DETAILS
      },
      {
        path: '**',
        redirectTo: RedirectionEnum.PROFILE_DETAILS
      }
    ]
  },
  {
    path: RedirectionEnum.PRIVACY_POLICY,
    title: 'page.titles.privacy',
    data: {description: 'page.descriptions.privacy'},
    loadComponent: () => import('./legal/privacy-policy/privacy-policy.component').then(m => m.PrivacyPolicyComponent)
  },
  {
    path: RedirectionEnum.TERMS,
    title: 'page.titles.terms',
    data: {description: 'page.descriptions.terms'},
    loadComponent: () =>
      import('./legal/terms-of-service/terms-of-service.component').then(m => m.TermsOfServiceComponent)
  },
  {
    path: RedirectionEnum.COOKIES,
    title: 'page.titles.cookies',
    data: {description: 'page.descriptions.cookies'},
    loadComponent: () => import('./legal/cookie-policy/cookie-policy.component').then(m => m.CookiePolicyComponent)
  },
  {
    path: RedirectionEnum.ACCESS_DENIED,
    title: 'page.titles.accessDenied',
    data: {description: 'page.descriptions.accessDenied'},
    loadComponent: () => import('./error/access-denied/access-denied.component').then(m => m.AccessDeniedComponent)
  },
  {
    path: RedirectionEnum.NOT_FOUND,
    title: 'page.titles.notFound',
    data: {description: 'page.descriptions.notFound'},
    loadComponent: () => import('./error/not-found/not-found.component').then(m => m.NotFoundComponent)
  },
  {
    path: '**',
    title: 'page.titles.notFound',
    data: {description: 'page.descriptions.notFound'},
    loadComponent: () => import('./error/not-found/not-found.component').then(m => m.NotFoundComponent)
  }
];
