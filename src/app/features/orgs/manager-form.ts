import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { AccountError } from '../accounts/account';
import { CreatedAccount } from '../accounts/account-form';
import { AccountsService } from '../accounts/accounts.service';
import { authErrorMessage } from '../auth/auth-error';
import { normalizePhone } from '../auth/phone';
import { Org } from './org';

/** Adds a transport manager of one organisation. */
@Component({
  imports: [ReactiveFormsModule, MatButton, MatError, MatFormField, MatInput, MatLabel],
  selector: 'app-manager-form',
  template: `
    <form class="stack" [formGroup]="form" (ngSubmit)="submit()">
      <h2>Add manager for {{ org().name }}</h2>
      <mat-form-field>
        <mat-label>Name</mat-label>
        <input matInput formControlName="name" autocomplete="off" />
        <mat-error>Enter a name</mat-error>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Phone number</mat-label>
        <input matInput type="tel" formControlName="phone" autocomplete="off" />
        <mat-error>Enter a valid phone number</mat-error>
      </mat-form-field>
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <button matButton="filled" type="submit" [disabled]="busy()">Create account</button>
    </form>
  `,
})
export class ManagerForm {
  readonly org = input.required<Org>();
  readonly created = output<CreatedAccount>();

  private readonly accounts = inject(AccountsService);

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: (control) => (normalizePhone(control.value ?? '') ? null : { phone: true }),
    }),
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async submit(): Promise<void> {
    const value = this.form.getRawValue();
    const name = value.name.trim();
    const phone = normalizePhone(value.phone);
    if (this.form.invalid || !name || !phone || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);
    try {
      const password = await this.accounts.create({
        name,
        phone,
        role: 'manager',
        orgId: this.org().id,
      });
      this.created.emit({ name, phone, password });
    } catch (error) {
      this.error.set(error instanceof AccountError ? error.message : authErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
