import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatButtonModule} from '@angular/material/button';
import {TranslatePipe} from '@ngx-translate/core';
import {FormattedTextComponent} from '../../../_shared-components/formatted-text/formatted-text.component';

export interface AnnouncementDetailDialogData {
  readonly title: string;
  readonly body: string;
  readonly formattedDate: string;
}

@Component({
  selector: 'app-announcement-detail-dialog',
  templateUrl: './announcement-detail-dialog.component.html',
  styleUrl: './announcement-detail-dialog.component.scss',
  imports: [MatDialogModule, MatButtonModule, TranslatePipe, FormattedTextComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AnnouncementDetailDialogComponent {
  protected readonly data = inject<AnnouncementDetailDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<AnnouncementDetailDialogComponent>);

  protected close(): void {
    this.dialogRef.close();
  }
}
