import {TestBed} from '@angular/core/testing';
import {PublicSettingsFacade} from './public-settings.facade';
import {PublicSettingsService} from './public-settings.service';
import {of} from 'rxjs';
import {PublicSettings} from '../../_models/settings/public-settings';

describe('PublicSettingsFacade', () => {
  let facade: PublicSettingsFacade;
  let mockSettingsDb: any;

  const sampleSettings: PublicSettings = {
    id: 'general',
    allowForRegistering: true,
    allowForProfilePictureChange: true,
    allowDarkMode: false
  };

  beforeEach(() => {
    mockSettingsDb = {
      getDocument: vi.fn().mockName('PublicSettingsService.getDocument'),
      update: vi.fn().mockName('PublicSettingsService.update'),
      setDocument: vi.fn().mockName('PublicSettingsService.setDocument')
    };
    mockSettingsDb.getDocument.mockReturnValue(of(sampleSettings));

    TestBed.configureTestingModule({
      providers: [PublicSettingsFacade, {provide: PublicSettingsService, useValue: mockSettingsDb}]
    });

    facade = TestBed.inject(PublicSettingsFacade);
  });

  it('should be created', () => {
    expect(facade).toBeTruthy();
  });

  it('should correctly expose computed signals from settings', () => {
    expect(facade.allowForRegistering()).toBe(true);
    expect(facade.allowForProfilePictureChange()).toBe(true);
    expect(facade.allowDarkMode()).toBe(false);
    expect(facade.announcementsEnabled()).toBe(false);
  });

  it('should update settings successfully without persisting id field', async () => {
    mockSettingsDb.update.mockReturnValue(Promise.resolve());

    await facade.saveSettings(sampleSettings);
    expect(mockSettingsDb.update).toHaveBeenCalledWith('general', {
      allowForRegistering: true,
      allowForProfilePictureChange: true,
      allowDarkMode: false
    });
  });

  it('should fallback to setDocument if document is not-found', async () => {
    mockSettingsDb.update.mockReturnValue(Promise.reject({code: 'not-found'}));
    mockSettingsDb.setDocument.mockReturnValue(Promise.resolve());

    await facade.saveSettings(sampleSettings);
    expect(mockSettingsDb.setDocument).toHaveBeenCalledWith('general', sampleSettings);
  });

  it('should rethrow any other errors', async () => {
    mockSettingsDb.update.mockReturnValue(Promise.reject({code: 'permission-denied'}));

    await expect(facade.saveSettings(sampleSettings)).rejects.toEqual({code: 'permission-denied'});
  });
});
