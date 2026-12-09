import {provideZonelessChangeDetection} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {MobileKeyboardService} from './mobile-keyboard.service';

describe('MobileKeyboardService', () => {
  let service: MobileKeyboardService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), MobileKeyboardService]
    });
    service = TestBed.inject(MobileKeyboardService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
