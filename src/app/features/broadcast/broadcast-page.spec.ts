import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Account } from '../accounts/account';
import { AccountsService } from '../accounts/accounts.service';
import { AuthService } from '../auth/auth.service';
import { OrgsService } from '../orgs/orgs.service';
import { VansService } from '../vans/vans.service';
import { BroadcastPage } from './broadcast-page';
import { BroadcastService } from './broadcast.service';
import { InboxBell } from './inbox-bell';
import { parseInbox } from './broadcast';

const person = (uid: string, role: Account['role'], orgId: string | null): Account => ({
  uid,
  name: uid,
  phone: '',
  role,
  orgId,
  vanId: null,
  active: true,
  mustChangePassword: false,
});

const profile = { uid: 'admin1', name: 'Admin', role: 'admin', orgId: null, vanId: null };

function setup(send = vi.fn(async () => undefined)) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { state: signal({ status: 'signedIn', profile }) } },
      {
        provide: AccountsService,
        useValue: {
          accounts$: of([
            person('d1', 'driver', 'o1'),
            person('m1', 'manager', 'o1'),
            person('p1', 'passenger', 'o1'),
            person('p2', 'passenger', 'o2'),
          ]),
        },
      },
      {
        provide: OrgsService,
        useValue: {
          orgs$: of([
            { id: 'o1', name: 'Hill School', type: 'company' },
            { id: 'o2', name: 'Lake Office', type: 'company' },
          ]),
        },
      },
      { provide: VansService, useValue: { vans$: of([]) } },
      {
        provide: BroadcastService,
        useValue: { broadcasts$: of([]), send, riderAccounts: vi.fn(async () => []) },
      },
    ],
  });
  const fixture = TestBed.createComponent(BroadcastPage);
  return { fixture, send, page: fixture.nativeElement as HTMLElement };
}

const type = (page: HTMLElement, selector: string, value: string) => {
  const field = page.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
  field.value = value;
  field.dispatchEvent(new Event('input'));
};

describe('BroadcastPage', () => {
  it('says how many people it reaches, then sends once confirmed, as the signed-in admin', async () => {
    const { fixture, page, send } = setup();
    await fixture.whenStable();
    expect(page.textContent).toContain('This will reach 4 people.');

    type(page, 'input[formcontrolname="title"]', 'New version');
    type(page, 'textarea', 'Please update the app.');
    page.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(send).not.toHaveBeenCalled();
    expect(page.textContent).toContain('Send to 4 people now?');

    const confirm = [...page.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Send now'),
    )!;
    confirm.click();
    await fixture.whenStable();

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'New version',
        body: 'Please update the app.',
        audience: 'both',
      }),
      'admin1',
    );
    expect(page.textContent).toContain('Sent.');
  });

  it('does not send a draft that is missing its text', async () => {
    const { fixture, page, send } = setup();
    await fixture.whenStable();
    page.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();

    expect(send).not.toHaveBeenCalled();
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Enter a title.');
  });
});

describe('InboxBell', () => {
  it('counts the unread messages for the signed-in person', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { state: signal({ status: 'signedIn', profile: { ...profile, uid: 'm1' } }) },
        },
        {
          provide: BroadcastService,
          useValue: {
            inbox$: (uid: string) =>
              of(
                uid === 'm1'
                  ? parseInbox({
                      a: { type: 'update', title: 'One', body: 'x', at: 1 },
                      b: { type: 'notice', title: 'Two', body: 'x', at: 2 },
                      c: { type: 'notice', title: 'Three', body: 'x', at: 3, read: true },
                    })
                  : [],
              ),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InboxBell);
    await fixture.whenStable();
    const bell = fixture.nativeElement as HTMLElement;

    expect(bell.querySelector('.badge')?.textContent?.trim()).toBe('2');
    expect(bell.querySelector('a')?.getAttribute('aria-label')).toBe('Messages, 2 unread');
  });
});
