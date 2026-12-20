import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { catchError, of, switchMap } from 'rxjs';
import { Account } from '../accounts/account';
import { AuthService } from '../auth/auth.service';
import { normalizePhone } from '../auth/phone';
import { findAccounts, phoneChangeMessage, resettable } from './password';
import { PasswordsService } from './passwords.service';

/** The most rows on screen: searching narrows them. */
const shown = 30;

/** Gives someone who forgot their password a temporary one, or a new sign-in number. */
@Component({
  imports: [MatButton, MatFormField, MatHint, MatInput, MatLabel],
  selector: 'app-passwords',
  styleUrl: './passwords.scss',
  templateUrl: './passwords.html',
})
export class Passwords {
  private readonly service = inject(PasswordsService);
  private readonly state = inject(AuthService).state;

  private readonly profile = computed(() => {
    const state = this.state();
    return state.status === 'signedIn' ? state.profile : null;
  });

  /** Undefined while loading, null when they could not be read. */
  private readonly accounts = toSignal(
    toObservable(this.profile).pipe(
      switchMap((profile) =>
        profile ? this.service.accountsFor(profile).pipe(catchError(() => of(null))) : of([]),
      ),
    ),
  );

  protected readonly search = signal('');
  protected readonly failed = computed(() => this.accounts() === null);
  private readonly found = computed(() => {
    const accounts = this.accounts();
    const profile = this.profile();
    if (!accounts || !profile) return undefined;
    return findAccounts(resettable(accounts, profile), this.search());
  });
  protected readonly rows = computed(() => this.found()?.slice(0, shown));
  protected readonly more = computed(() => (this.found()?.length ?? 0) > shown);

  /** The account whose reset is waiting to be confirmed. */
  protected readonly asking = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly done = signal<{ account: Account; password: string } | null>(null);

  /** The account whose number is being changed, and the number typed so far. */
  protected readonly changing = signal<string | null>(null);
  protected readonly newPhone = signal('');
  protected readonly phoneDone = signal<{ account: Account; phone: string } | null>(null);
  protected readonly phoneProblem = computed(() => {
    const text = this.newPhone().trim();
    if (text === '') return null;
    return normalizePhone(text) ? null : 'Enter a valid phone number.';
  });
  protected readonly canChange = computed(
    () => this.newPhone().trim() !== '' && normalizePhone(this.newPhone()) !== null,
  );

  protected typed(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  protected ask(account: Account): void {
    this.clearMessages();
    this.changing.set(null);
    this.asking.set(account.uid);
  }

  protected askPhone(account: Account): void {
    this.clearMessages();
    this.asking.set(null);
    this.newPhone.set('');
    this.changing.set(account.uid);
  }

  protected typedPhone(event: Event): void {
    this.newPhone.set((event.target as HTMLInputElement).value);
  }

  protected async changePhone(account: Account): Promise<void> {
    const phone = normalizePhone(this.newPhone());
    if (this.busy() || !phone) return;
    this.busy.set(true);
    try {
      this.phoneDone.set({ account, phone: await this.service.changePhone(account.uid, phone) });
      this.changing.set(null);
    } catch (error) {
      this.error.set(phoneChangeMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  private clearMessages(): void {
    this.done.set(null);
    this.phoneDone.set(null);
    this.error.set(null);
  }

  protected async reset(account: Account): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      this.done.set({ account, password: await this.service.reset(account.uid) });
    } catch {
      this.error.set('Could not reset the password. Try again.');
    } finally {
      this.asking.set(null);
      this.busy.set(false);
    }
  }
}
