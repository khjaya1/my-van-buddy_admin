import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { MatOption, MatSelect } from '@angular/material/select';
import { catchError, of, switchMap } from 'rxjs';
import { MapPicker, Pin, pinColors } from '../../shared/map/map-picker';
import { AccountError } from '../accounts/account';
import { AccountsService } from '../accounts/accounts.service';
import { authErrorMessage } from '../auth/auth-error';
import { normalizePhone } from '../auth/phone';
import { PasswordsService } from '../passwords/passwords.service';
import { Point } from '../vans/destination';
import { Van } from '../vans/van';
import { VansService } from '../vans/vans.service';
import { Rider, RiderDetails, accountText, fullTrips, parseFee } from './rider';
import { RidersService } from './riders.service';

/** The children and adults who ride a van, in pickup order. */
@Component({
  imports: [
    ReactiveFormsModule,
    MapPicker,
    MatButton,
    MatCheckbox,
    MatFormField,
    MatInput,
    MatLabel,
    MatOption,
    MatRadioButton,
    MatRadioGroup,
    MatSelect,
  ],
  selector: 'app-van-riders',
  templateUrl: './van-riders.html',
})
export class VanRiders {
  readonly van = input.required<Van>();

  private readonly vans = inject(VansService);
  private readonly service = inject(RidersService);
  private readonly passwords = inject(PasswordsService);
  private readonly accounts = toSignal(
    inject(AccountsService).accounts$.pipe(catchError(() => of(null))),
  );
  /** Undefined while loading, null when it could not be read. */
  private readonly riders = toSignal(
    toObservable(computed(() => this.van().id)).pipe(
      switchMap((id) => this.vans.riders$(id).pipe(catchError(() => of(null)))),
    ),
  );

  protected readonly rows = computed(() =>
    this.riders()?.map((rider) => {
      const account = this.accounts()?.find((entry) => entry.uid === rider.accountUid);
      const stop = this.van().destinations.find((entry) => entry.id === rider.destinationId);
      const trips = [rider.morning && 'Morning', rider.afternoon && 'Afternoon'];
      return {
        rider,
        account: account ? accountText(rider.name, account) : '—',
        school: stop?.label ?? '—',
        trips: trips.filter(Boolean).join(', '),
      };
    }),
  );
  protected readonly failed = computed(() => this.riders() === null);

  protected readonly form = new FormGroup({
    who: new FormControl<'child' | 'adult'>('child', { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true }),
    parentName: new FormControl('', { nonNullable: true }),
    name: new FormControl('', { nonNullable: true }),
    destinationId: new FormControl('', { nonNullable: true }),
    homeLabel: new FormControl('', { nonNullable: true }),
    fee: new FormControl('', { nonNullable: true }),
    morning: new FormControl(true, { nonNullable: true }),
    afternoon: new FormControl(true, { nonNullable: true }),
  });
  private readonly who = toSignal(this.form.controls.who.valueChanges, { initialValue: 'child' });
  protected readonly adult = computed(() => this.who() === 'adult');
  protected readonly editing = signal<Rider | null>(null);
  protected readonly removing = signal<string | null>(null);
  protected readonly point = signal<Point | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Kept on screen until the page is left: the password is not stored anywhere. */
  protected readonly created = signal<{
    phone: string;
    password: string;
    reset?: boolean;
  } | null>(null);

  /** Whether the reset is waiting to be confirmed. */
  protected readonly askingReset = signal(false);
  /** The account of the passenger being edited, shared by a parent's children. */
  protected readonly holder = computed(() => {
    const uid = this.editing()?.accountUid;
    return this.accounts()?.find((entry) => entry.uid === uid) ?? null;
  });

  protected readonly pins = computed((): Pin[] => {
    const point = this.point();
    const pins: Pin[] = this.van().destinations.map((stop) => ({
      ...stop,
      mark: 'S',
      title: stop.label,
      color: pinColors.stop,
    }));
    if (point) pins.push({ ...point, mark: 'H', title: 'Home', color: pinColors.home });
    return pins;
  });

  protected edit(rider: Rider): void {
    this.editing.set(rider);
    this.askingReset.set(false);
    this.point.set(rider.home);
    this.error.set(null);
    this.form.patchValue({
      ...rider,
      homeLabel: rider.home?.label ?? '',
      fee: rider.monthlyFee?.toString() ?? '',
    });
  }

  protected cancel(): void {
    this.editing.set(null);
    this.askingReset.set(false);
    this.point.set(null);
    this.error.set(null);
    this.form.reset();
  }

  /** Gives the passenger's account a temporary password. */
  protected async resetPassword(): Promise<void> {
    const account = this.holder();
    if (!account || this.busy()) return;

    this.busy.set(true);
    this.error.set(null);
    this.created.set(null);
    try {
      const password = await this.passwords.reset(account.uid);
      this.created.set({ phone: account.phone, password, reset: true });
    } catch {
      this.error.set('Could not reset the password.');
    } finally {
      this.askingReset.set(false);
      this.busy.set(false);
    }
  }

  protected async save(): Promise<void> {
    const value = this.form.getRawValue();
    const riders = this.riders();
    const editing = this.editing();
    const point = this.point();
    const phone = normalizePhone(value.phone);
    if (!riders || this.busy()) return;

    const fee = parseFee(value.fee);
    // An older record may be saved without one
    const feeNeeded = !editing || editing.monthlyFee !== null || value.fee.trim() !== '';

    const full = fullTrips(riders, this.van().maxPassengers, value, editing?.id);
    const problem =
      (!editing &&
        !phone &&
        (value.who === 'adult'
          ? "Enter the passenger's phone number."
          : "Enter the parent's phone number.")) ||
      (!value.name.trim() && "Enter the rider's name.") ||
      (feeNeeded && fee === null && 'Enter the monthly fee in rupees.') ||
      (!value.destinationId && 'Choose a school or office.') ||
      (!point && "Click the map to place the rider's home.") ||
      (!value.morning && !value.afternoon && 'Choose at least one trip.') ||
      (full.length && `No seat left on the ${full.join(' and ')} trip.`);
    if (problem || !point) return this.error.set(problem || null);

    const details: RiderDetails = {
      name: value.name.trim(),
      destinationId: value.destinationId,
      morning: value.morning,
      afternoon: value.afternoon,
      home: { lat: point.lat, lng: point.lng, label: value.homeLabel.trim() || 'Home' },
      ...(fee !== null && { monthlyFee: fee }),
    };
    this.busy.set(true);
    this.error.set(null);
    try {
      if (editing) {
        await this.service.edit(this.van().id, editing.id, details);
      } else {
        const password = await this.service.add(this.van(), riders, details, {
          phone: phone!,
          name: value.who === 'adult' ? details.name : value.parentName,
        });
        if (password) this.created.set({ phone: phone!, password });
      }
      this.cancel();
    } catch (error) {
      this.error.set(error instanceof AccountError ? error.message : authErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected move(id: string, step: -1 | 1): Promise<void> {
    return this.write((riders) => this.service.move(this.van().id, riders, id, step));
  }

  protected remove(rider: Rider): Promise<void> {
    this.removing.set(null);
    return this.write((riders) => this.service.remove(this.van().id, riders, rider));
  }

  private async write(save: (riders: Rider[]) => Promise<void>): Promise<void> {
    const riders = this.riders();
    if (!riders) return;
    this.error.set(null);
    try {
      await save(riders);
    } catch {
      this.error.set('Could not save. Try again.');
    }
  }
}
