import { TestBed } from '@angular/core/testing';
import { NetworkStatusService } from './network-status.service';

describe('NetworkStatusService', () => {
  let service: NetworkStatusService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NetworkStatusService);
  });

  it('should be created with initial online status matching navigator.onLine', () => {
    expect(service).toBeTruthy();
    expect(service.isOnline()).toBe(navigator.onLine);
  });

  it('should update isOnline to false on window offline event and true on online event', () => {
    window.dispatchEvent(new Event('offline'));
    expect(service.isOnline()).toBe(false);

    window.dispatchEvent(new Event('online'));
    expect(service.isOnline()).toBe(true);
  });

  it('should remove event listeners when destroyed', () => {
    window.dispatchEvent(new Event('online'));
    expect(service.isOnline()).toBe(true);

    TestBed.resetTestingModule();

    window.dispatchEvent(new Event('offline'));
    expect(service.isOnline()).toBe(true);
  });
});
