import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {TranslatePipe} from '@ngx-translate/core';
import {MatCardModule} from '@angular/material/card';
import {MatIconModule} from '@angular/material/icon';
import {AuthService} from '../../_services/auth/auth.service';
import {SkeletonComponent} from '../../_shared-components/skeleton/skeleton.component';
import {select_roles} from '../../_models/registration/select/select-roles';

@Component({
  selector: 'app-profile-roles',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, MatCardModule, MatIconModule, SkeletonComponent],
  templateUrl: './profile-roles.component.html',
  styleUrl: './profile-roles.component.scss'
})
export class ProfileRolesComponent {
  private readonly authService = inject(AuthService);

  readonly user = this.authService.currentUser;
  readonly isLoading = this.authService.isLoading;

  readonly currentUserRoles = computed(() => {
    const roles = this.user()?.roles ?? [];
    return roles
      .map(r => select_roles.find(sr => sr.value === r))
      .filter((r): r is NonNullable<typeof r> => r !== undefined);
  });
}
