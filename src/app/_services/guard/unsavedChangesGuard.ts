import {inject} from '@angular/core';
import {CanDeactivateFn} from '@angular/router';
import {map} from 'rxjs';
import {DialogType} from '../../_models/dialog/dialog-type';
import {CustomTranslateService} from '../translate/custom-translate.service';
import {DialogService} from '../util/dialog.service';

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = component => {
  if (!component?.hasUnsavedChanges?.()) {
    return true;
  }

  const dialogService = inject(DialogService);
  const translateService = inject(CustomTranslateService);

  return dialogService
    .openConfirmDialogWithData({
      title: translateService.get('guard.unsavedChanges.title'),
      message: translateService.get('guard.unsavedChanges.message'),
      popupType: DialogType.WARNING,
      icon: 'edit_note',
      iconColor: 'warn',
      cancelButtonText: translateService.get('guard.unsavedChanges.leave'),
      confirmButtonText: translateService.get('guard.unsavedChanges.stay')
    })
    .afterClosed()
    .pipe(map(result => result === false));
};
