import {provideZonelessChangeDetection} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideTranslateService} from '@ngx-translate/core';
import {CustomDatepickerIntl} from './custom-datepicker-intl.service';

describe('CustomDatepickerIntl', () => {
  let service: CustomDatepickerIntl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideTranslateService(), CustomDatepickerIntl]
    });
    service = TestBed.inject(CustomDatepickerIntl);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
