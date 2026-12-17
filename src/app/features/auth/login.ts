import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router } from '@angular/router';
import { authErrorMessage } from './auth-error';
import { AuthService } from './auth.service';
import { normalizePhone } from './phone';

@Component({
  imports: [ReactiveFormsModule, MatButton, MatError, MatFormField, MatInput, MatLabel],
  selector: 'app-login',
  styleUrl: './auth-form.scss',
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = new FormGroup({
    phone: new FormControl('', {
      nonNullable: true,
      validators: (control) => (normalizePhone(control.value ?? '') ? null : { phone: true }),
    }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });
  protected readonly busy = signal(false);
  /** Whether the help for a forgotten password is showing. */
  protected readonly forgot = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = this.auth.notice;

  protected async submit(): Promise<void> {
    const { phone, password } = this.form.getRawValue();
    const normalized = normalizePhone(phone);
    if (this.form.invalid || !normalized) return;

    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.signIn(normalized, password);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(authErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
