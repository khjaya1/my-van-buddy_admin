import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AccountsService } from '../accounts/accounts.service';
import { PasswordsService } from '../passwords/passwords.service';
import { VansService } from '../vans/vans.service';
import { RidersService } from './riders.service';
import { VanRiders } from './van-riders';

const account = {
  uid: 'p',
  name: 'Pat',
  phone: '+94771234567',
  role: 'passenger',
  orgId: 'o',
  vanId: null,
  active: true,
  mustChangePassword: false,
};
const rider = {
  id: 'r',
  name: 'Kid',
  accountUid: 'p',
  home: null,
  destinationId: '',
  order: 1,
  morning: true,
  afternoon: true,
  monthlyFee: null,
};
const van = {
  id: 'v',
  orgId: 'o',
  plate: 'AB-1234',
  name: 'Blue',
  driverUid: null,
  maxPassengers: 12,
  start: null,
  destinations: [],
};

describe('VanRiders', () => {
  it("resets the passenger's password from the edit form, once confirmed", async () => {
    const reset = vi.fn().mockResolvedValue('temp-password');
    TestBed.configureTestingModule({
      providers: [
        { provide: AccountsService, useValue: { accounts$: of([account]) } },
        { provide: VansService, useValue: { riders$: () => of([rider]) } },
        { provide: RidersService, useValue: {} },
        { provide: PasswordsService, useValue: { reset } },
      ],
    });
    const fixture = TestBed.createComponent(VanRiders);
    fixture.componentRef.setInput('van', {
      ...van,
      destinations: [{ id: 's', label: 'School', lat: 1, lng: 1, kind: 'school' }],
    });
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (label: string) => {
      [...page.querySelectorAll('button')]
        .find((button) => button.textContent?.includes(label))
        ?.click();
      await fixture.whenStable();
    };

    await press('Edit');
    await press('Reset password');
    expect(reset).not.toHaveBeenCalled();
    await press('Confirm: new password for Pat');

    expect(reset).toHaveBeenCalledWith('p');
    expect(page.textContent).toContain('temp-password');
  });
});
