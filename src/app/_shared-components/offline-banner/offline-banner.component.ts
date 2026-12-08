import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { NetworkStatusService } from '../../_services/util/network-status.service';

@Component({
  selector: 'app-offline-banner',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, TranslatePipe],
  templateUrl: './offline-banner.component.html',
  styleUrl: './offline-banner.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OfflineBannerComponent {
  private readonly networkStatus = inject(NetworkStatusService);

  readonly dismissed = signal(false);
  readonly visible = computed(() => !this.networkStatus.isOnline() && !this.dismissed());

  constructor() {
    effect(() => {
      if (this.networkStatus.isOnline()) {
        this.dismissed.set(false);
      }
    });
  }

  dismiss(): void {
    this.dismissed.set(true);
  }
}
