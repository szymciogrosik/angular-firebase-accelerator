import {ChangeDetectionStrategy, Component} from '@angular/core';
import {MatCardModule} from '@angular/material/card';
import {RouterLink} from '@angular/router';
import {TranslatePipe} from '@ngx-translate/core';
import {BrandIconComponent} from '../../_shared-components/brand-icon/brand-icon.component';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [MatCardModule, RouterLink, TranslatePipe, BrandIconComponent],
  templateUrl: './access-denied.component.html',
  styleUrl: './access-denied.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AccessDeniedComponent {}
