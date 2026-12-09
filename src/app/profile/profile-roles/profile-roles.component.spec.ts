import {provideZonelessChangeDetection, signal} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideTranslateService} from '@ngx-translate/core';
import {AuthService} from '../../_services/auth/auth.service';
import {ProfileRolesComponent} from './profile-roles.component';

describe('ProfileRolesComponent', () => {
  let component: ProfileRolesComponent;
  let fixture: ComponentFixture<ProfileRolesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfileRolesComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTranslateService(),
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({id: '1', uid: '1', email: 'u@test.com', firstName: 'A', lastName: 'B', roles: []}),
            isLoading: signal(false)
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileRolesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
