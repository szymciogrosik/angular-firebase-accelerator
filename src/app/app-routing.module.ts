import {RouterModule, Routes} from '@angular/router';
import {HomeComponent} from './home/home.component';
import {RedirectionEnum} from '../utils/redirection.enum';
import {StatusComponent} from "./status/status.component";
import {LoginComponent} from "./login/login.component";
import {AdminComponent} from "./admin/admin.component";
import {UsersComponent} from "./admin/settings/global-settings/users/users.component";
import {PublicSettingsComponent} from "./admin/settings/global-settings/public-settings/public-settings.component";
import {authenticatedGuard} from "./_services/guard/authenticatedGuard";
import {adminPageGuard} from "./_services/guard/adminPageGuard";
import {adminRoleGuard} from "./_services/guard/adminRoleGuard";
import {AccessRole} from "./_models/user/access-role";
import {ProfileComponent} from "./profile/profile.component";
import {ProfileDetailsComponent} from "./profile/profile-details/profile-details.component";
import {ProfileRolesComponent} from "./profile/profile-roles/profile-roles.component";
import {PrivacyPolicyComponent} from "./legal/privacy-policy/privacy-policy.component";
import {TermsOfServiceComponent} from "./legal/terms-of-service/terms-of-service.component";
import {CookiePolicyComponent} from "./legal/cookie-policy/cookie-policy.component";

const appRoutes: Routes = [
  {
    path: RedirectionEnum.HOME,
    component: HomeComponent
  },
  {
    path: RedirectionEnum.STATUS,
    component: StatusComponent
  },
  {
    path: RedirectionEnum.LOGIN,
    component: LoginComponent
  },
  {
    path: RedirectionEnum.ADMIN,
    component: AdminComponent,
    canActivate: [authenticatedGuard, adminPageGuard],
    children: [
      {
        path: RedirectionEnum.ADMIN_SETTINGS_GLOBAL_USERS,
        component: UsersComponent,
        canActivate: [adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS])]
      },
      {
        path: RedirectionEnum.ADMIN_SETTINGS_GLOBAL_PUBLIC,
        component: PublicSettingsComponent,
        canActivate: [adminRoleGuard([AccessRole.ADMIN_CORE_SETTINGS])]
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
    component: ProfileComponent,
    canActivate: [authenticatedGuard],
    children: [
      {
        path: RedirectionEnum.PROFILE_DETAILS,
        component: ProfileDetailsComponent
      },
      {
        path: RedirectionEnum.PROFILE_ROLES,
        component: ProfileRolesComponent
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
    component: PrivacyPolicyComponent
  },
  {
    path: RedirectionEnum.TERMS,
    component: TermsOfServiceComponent
  },
  {
    path: RedirectionEnum.COOKIES,
    component: CookiePolicyComponent
  },
  // otherwise redirect to home
  {path: '**', redirectTo: ''}
];

export const routing = RouterModule.forRoot(appRoutes, {
  scrollPositionRestoration: 'top',
  anchorScrolling: 'enabled'
});

