import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {TranslatePipe} from '@ngx-translate/core';
import {MatCardModule} from '@angular/material/card';
import {RedirectionEnum} from '../../utils/redirection.enum';
import {
  SectionNavItem,
  SectionNavLayoutComponent
} from '../_shared-components/section-nav-layout/section-nav-layout.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    RouterOutlet,
    TranslatePipe,
    MatCardModule,
    SectionNavLayoutComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProfileComponent {
  private readonly profileBaseRoute = `${RedirectionEnum.SEP}${RedirectionEnum.PROFILE}${RedirectionEnum.SEP}`;

  readonly profileNavTree: ReadonlyArray<SectionNavItem> = [
    {
      id: 'details',
      labelKey: 'profile.tab.details',
      icon: 'person',
      route: `${this.profileBaseRoute}${RedirectionEnum.PROFILE_DETAILS}`
    },
    {
      id: 'roles',
      labelKey: 'profile.tab.roles',
      icon: 'verified_user',
      route: `${this.profileBaseRoute}${RedirectionEnum.PROFILE_ROLES}`
    }
  ];
}
