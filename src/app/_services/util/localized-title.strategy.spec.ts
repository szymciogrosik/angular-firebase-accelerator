import {TestBed} from '@angular/core/testing';
import {Title} from '@angular/platform-browser';
import {RouterStateSnapshot} from '@angular/router';
import {TranslateService} from '@ngx-translate/core';
import {Subject} from 'rxjs';
import {LocalizedTitleStrategy} from './localized-title.strategy';
import {CustomTranslateService} from '../translate/custom-translate.service';

describe('LocalizedTitleStrategy', () => {
  let strategy: LocalizedTitleStrategy;
  let titleSpy: any;
  let customTranslateSpy: any;
  let onLangChange$: Subject<any>;

  beforeEach(() => {
    titleSpy = {
      setTitle: vi.fn().mockName('Title.setTitle')
    };
    customTranslateSpy = {
      get: vi.fn().mockName('CustomTranslateService.get')
    };
    onLangChange$ = new Subject<any>();

    TestBed.configureTestingModule({
      providers: [
        LocalizedTitleStrategy,
        {provide: Title, useValue: titleSpy},
        {provide: CustomTranslateService, useValue: customTranslateSpy},
        {provide: TranslateService, useValue: {onLangChange: onLangChange$.asObservable()}}
      ]
    });

    strategy = TestBed.inject(LocalizedTitleStrategy);
  });

  it('should translate the route title key and set document title', () => {
    vi.spyOn(strategy, 'buildTitle').mockReturnValue('page.title.admin');
    customTranslateSpy.get.mockReturnValue('Admin Panel');

    strategy.updateTitle({root: {data: {}, firstChild: null}} as unknown as RouterStateSnapshot);

    expect(customTranslateSpy.get).toHaveBeenCalledWith('page.title.admin');
    expect(titleSpy.setTitle).toHaveBeenCalledWith('Admin Panel');
  });

  it('should fall back to page.title when route title is empty', () => {
    vi.spyOn(strategy, 'buildTitle').mockReturnValue(undefined);
    customTranslateSpy.get.mockReturnValue('Default App Title');

    strategy.updateTitle({root: {data: {}, firstChild: null}} as unknown as RouterStateSnapshot);

    expect(customTranslateSpy.get).toHaveBeenCalledWith('page.title');
    expect(titleSpy.setTitle).toHaveBeenCalledWith('Default App Title');
  });

  it('should update document title when language changes', () => {
    vi.spyOn(strategy, 'buildTitle').mockReturnValue('page.title.admin');
    customTranslateSpy.get.mockReturnValue('Admin Panel');

    strategy.updateTitle({root: {data: {}, firstChild: null}} as unknown as RouterStateSnapshot);
    expect(titleSpy.setTitle).toHaveBeenCalledWith('Admin Panel');

    customTranslateSpy.get.mockReturnValue('Panel Administratora');
    onLangChange$.next({lang: 'pl'});

    expect(titleSpy.setTitle).toHaveBeenCalledWith('Panel Administratora');
  });
});
