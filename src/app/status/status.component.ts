import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {catchError, map, of} from 'rxjs';
import {AssetsService} from '../_services/util/assets.service';
import {LoggerService} from '../_services/logger/logger.service';
import {TranslatePipe} from '@ngx-translate/core';
import {SkeletonComponent} from '../_shared-components/skeleton/skeleton.component';
import {MatCardModule} from '@angular/material/card';

@Component({
  selector: 'app-status',
  templateUrl: './status.component.html',
  styleUrls: ['./status.component.scss'],
  standalone: true,
  imports: [TranslatePipe, MatCardModule, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusComponent {
  private readonly STATUS_URL = 'status/status.json';

  private readonly readAssetsService = inject(AssetsService);
  private readonly logger = inject(LoggerService);

  readonly lastDeployTime = toSignal<string | null | undefined>(
    this.readAssetsService.getResource<{lastDeployTime?: string}>(this.STATUS_URL).pipe(
      map(data => data?.lastDeployTime || null),
      catchError(error => {
        this.logger.error('Failed to load status.json', error);
        return of(null);
      })
    ),
    {initialValue: undefined}
  );
}
