import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { AccountForm, CreatedAccount } from '../accounts/account-form';
import { AccountsService } from '../accounts/accounts.service';
import { OrgsService } from '../orgs/orgs.service';
import { seatsText } from '../passengers/rider';
import { VanRiders } from '../passengers/van-riders';
import { normalizePlate, plateTaken } from './van';
import { VanStops } from './van-stops';
import { VansService } from './vans.service';

@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AccountForm,
    VanStops,
    VanRiders,
    MatButton,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
  ],
  selector: 'app-van-detail',
  templateUrl: './van-detail.html',
})
export class VanDetail {
  /** From the route. */
  readonly vanId = input.required<string>();

  private readonly service = inject(VansService);
  private readonly vans = toSignal(this.service.vans$.pipe(catchError(() => of(null))));
  private readonly orgs = toSignal(inject(OrgsService).orgs$.pipe(catchError(() => of(null))));
  private readonly accounts = toSignal(
    inject(AccountsService).accounts$.pipe(catchError(() => of(null))),
  );

  protected readonly failed = computed(
    () => this.vans() === null || this.orgs() === null || this.accounts() === null,
  );
  protected readonly loading = computed(() => !this.vans() || !this.orgs() || !this.accounts());
  protected readonly van = computed(() => this.vans()?.find((van) => van.id === this.vanId()));
  protected readonly org = computed(() => this.orgs()?.find((org) => org.id === this.van()?.orgId));
  protected readonly owner = computed(() =>
    this.accounts()?.find((entry) => entry.role === 'owner' && entry.vanId === this.vanId()),
  );
  protected readonly driver = computed(() =>
    this.accounts()?.find((entry) => entry.uid === this.van()?.driverUid),
  );

  private readonly passengers = toSignal(
    toObservable(this.vanId).pipe(
      switchMap((id) => this.service.riders$(id).pipe(catchError(() => of(null)))),
    ),
  );
  protected readonly seats = computed(() => {
    const passengers = this.passengers();
    const van = this.van();
    return passengers && van ? seatsText(passengers, van.maxPassengers) : null;
  });

  protected readonly form = new FormGroup({
    plate: new FormControl('', {
      nonNullable: true,
      validators: (control) => (normalizePlate(control.value ?? '') ? null : { plate: true }),
    }),
    name: new FormControl('', { nonNullable: true }),
    maxPassengers: new FormControl<number | null>(null, [
      Validators.min(1),
      Validators.max(100),
      Validators.pattern(/^\d+$/),
    ]),
  });
  protected readonly message = signal<string | null>(null);
  /** Kept on screen until the page is left: the password is not stored anywhere. */
  protected readonly created = signal<CreatedAccount | null>(null);

  constructor() {
    effect(() => {
      const van = this.van();
      if (van && this.form.pristine) {
        const { plate, name, maxPassengers } = van;
        this.form.setValue({ plate, name, maxPassengers });
      }
    });
  }

  protected async save(): Promise<void> {
    const value = this.form.getRawValue();
    const plate = normalizePlate(value.plate);
    const vans = this.vans();
    if (this.form.invalid || !plate || !vans) return;
    if (plateTaken(vans, plate, this.vanId())) {
      this.message.set('A van with this plate already exists.');
      return;
    }

    this.message.set(null);
    try {
      this.form.markAsPristine();
      await this.service.edit(this.vanId(), {
        plate,
        name: value.name.trim() || plate,
        maxPassengers: value.maxPassengers,
      });
      this.message.set('Saved.');
    } catch {
      this.message.set('Could not save. Try again.');
    }
  }
}
