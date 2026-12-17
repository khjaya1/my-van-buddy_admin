import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { Account, NewAccount } from '../accounts/account';
import { AccountsService } from '../accounts/accounts.service';
import { OrgsService } from '../orgs/orgs.service';
import { RidersService } from '../passengers/riders.service';
import { PasswordsService } from '../passwords/passwords.service';
import { VanDetail } from './van-detail';
import { VansService } from './vans.service';

describe('VanDetail', () => {
  it('shows the password although the account is listed before the save ends', async () => {
    const accounts$ = new BehaviorSubject<Account[]>([]);
    const create = vi.fn(async (account: NewAccount) => {
      accounts$.next([
        { vanId: null, ...account, uid: 'u', active: true, mustChangePassword: true },
      ]);
      await Promise.resolve();
      return 'temp-password';
    });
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
    TestBed.configureTestingModule({
      providers: [
        { provide: PasswordsService, useValue: {} },
        provideRouter([]),
        { provide: VansService, useValue: { vans$: of([van]), riders$: () => of([]) } },
        {
          provide: OrgsService,
          useValue: { orgs$: of([{ id: 'o', name: 'Sam', type: 'independent' }]) },
        },
        { provide: RidersService, useValue: {} },
        { provide: AccountsService, useValue: { accounts$, create } },
      ],
    });
    const fixture = TestBed.createComponent(VanDetail);
    fixture.componentRef.setInput('vanId', 'v');
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    const owner = page.querySelector('app-account-form')!;
    const phone = owner.querySelector<HTMLInputElement>('input[type="tel"]')!;
    phone.value = '0771234567';
    phone.dispatchEvent(new Event('input'));
    owner.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'owner', phone: '+94771234567', drives: true }),
    );
    expect(page.querySelector('.notice')?.textContent).toContain('temp-password');
    expect(page.textContent).toContain('Morning 0 of 12, afternoon 0 of 12');
  });
});
