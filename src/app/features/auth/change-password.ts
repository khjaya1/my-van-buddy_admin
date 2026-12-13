import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router } from '@angular/router';
import { authErrorMessage } from './auth-error';
import { AuthService } from './auth.service';

/** The same minimum as the phone app. */
const minLength = 8;

@Component({
  imports: [ReactiveFormsModule, MatButton, MatError, MatFormField, MatInput, MatLabel],
  selector: 'app-change-password',
  styleUrl: './auth-form.scss',
  templateUrl: './change-password.html',
})
export class ChangePassword {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly minLength = minLength;
  protected readonly form = new FormGroup({
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(minLength)],
    }),
    repeat: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async submit(): Promise<void> {
    const { password, repeat } = this.form.getRawValue();
    if (this.form.invalid) return;
    if (password !== repeat) {
      this.error.set('The passwords do not match.');
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.changePassword(password);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(authErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
