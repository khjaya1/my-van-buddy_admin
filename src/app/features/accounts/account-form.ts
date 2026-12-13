import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { authErrorMessage } from '../auth/auth-error';
import { normalizePhone } from '../auth/phone';
import { AccountError } from './account';
import { AccountsService } from './accounts.service';

export interface CreatedAccount {
  name: string;
  phone: string;
  password: string;
}

/** Adds the owner or a driver of one van. */
@Component({
  imports: [
    ReactiveFormsModule,
    MatButton,
    MatCheckbox,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
  ],
  selector: 'app-account-form',
  templateUrl: './account-form.html',
})
export class AccountForm implements OnInit {
  readonly role = input.required<'owner' | 'driver'>();
  readonly orgId = input.required<string>();
  readonly vanId = input.required<string>();
  readonly defaultName = input('');
  /** Ask an owner whether they drive. Off once the van has a driver. */
  readonly askDrives = input(false);
  readonly created = output<CreatedAccount>();

  private readonly accounts = inject(AccountsService);

  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: (control) => (normalizePhone(control.value ?? '') ? null : { phone: true }),
    }),
    drives: new FormControl(true, { nonNullable: true }),
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.form.controls.name.setValue(this.defaultName());
  }

  protected async submit(): Promise<void> {
    const { name, phone, drives } = this.form.getRawValue();
    const normalized = normalizePhone(phone);
    if (this.form.invalid || !normalized || !name.trim() || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);
    try {
      const role = this.role();
      const password = await this.accounts.create({
        name: name.trim(),
        phone: normalized,
        role,
        orgId: this.orgId(),
        vanId: this.vanId(),
        drives: role === 'driver' || (this.askDrives() && drives),
      });
      this.created.emit({ name: name.trim(), phone: normalized, password });
    } catch (error) {
      this.error.set(error instanceof AccountError ? error.message : authErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
