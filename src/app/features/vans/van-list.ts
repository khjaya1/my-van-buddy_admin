import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  FormGroupDirective,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { MatOption, MatSelect } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { AccountsService } from '../accounts/accounts.service';
import { OrgsService } from '../orgs/orgs.service';
import { seatsText } from '../passengers/rider';
import { normalizePlate, plateTaken } from './van';
import { VansService } from './vans.service';

@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButton,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    MatOption,
    MatRadioButton,
    MatRadioGroup,
    MatSelect,
  ],
  selector: 'app-van-list',
  templateUrl: './van-list.html',
})
export class VanList {
  private readonly service = inject(VansService);

  /** Undefined while loading, null when it could not be read. */
  private readonly vans = toSignal(this.service.vans$.pipe(catchError(() => of(null))));
  private readonly orgs = toSignal(inject(OrgsService).orgs$.pipe(catchError(() => of(null))));
  private readonly accounts = toSignal(
    inject(AccountsService).accounts$.pipe(catchError(() => of(null))),
  );

  private readonly seats = toSignal(
    toObservable(computed(() => this.vans()?.map((van) => van.id) ?? [])).pipe(
      switchMap((ids) => this.service.ridersByVan$(ids).pipe(catchError(() => of(null)))),
    ),
  );

  protected readonly failed = computed(
    () => this.vans() === null || this.orgs() === null || this.accounts() === null,
  );
  protected readonly companies = computed(() =>
    (this.orgs() ?? []).filter((org) => org.type === 'company'),
  );
  protected readonly rows = computed(() => {
    const vans = this.vans();
    const orgs = this.orgs();
    const accounts = this.accounts();
    if (!vans || !orgs || !accounts) return null;

    return vans.map((van) => {
      const org = orgs.find((entry) => entry.id === van.orgId);
      const riders = this.seats()?.[van.id];
      return {
        ...van,
        seats: riders ? seatsText(riders, van.maxPassengers) : '…',
        belongsTo: org?.type === 'independent' ? 'Single owner' : (org?.name ?? '—'),
        driver: accounts.find((entry) => entry.uid === van.driverUid)?.name ?? '—',
      };
    });
  });

  protected readonly form = new FormGroup({
    plate: new FormControl('', {
      nonNullable: true,
      validators: (control) => (normalizePlate(control.value ?? '') ? null : { plate: true }),
    }),
    name: new FormControl('', { nonNullable: true }),
    belongsTo: new FormControl<'owner' | 'org'>('owner', { nonNullable: true }),
    ownerName: new FormControl('', { nonNullable: true, validators: Validators.required }),
    orgId: new FormControl(
      { value: '', disabled: true },
      { nonNullable: true, validators: Validators.required },
    ),
  });
  protected readonly error = signal<string | null>(null);

  /** Only the field that applies is required. */
  protected belongsToChanged(belongsTo: 'owner' | 'org'): void {
    const { ownerName, orgId } = this.form.controls;
    if (belongsTo === 'owner') {
      ownerName.enable();
      orgId.disable();
    } else {
      ownerName.disable();
      orgId.enable();
    }
  }

  protected async submit(directive: FormGroupDirective): Promise<void> {
    const value = this.form.getRawValue();
    const plate = normalizePlate(value.plate);
    const vans = this.vans();
    if (this.form.invalid || !plate || !vans) return;
    if (plateTaken(vans, plate)) {
      this.error.set('A van with this plate already exists.');
      return;
    }
    const owner =
      value.belongsTo === 'owner' ? { ownerName: value.ownerName.trim() } : { orgId: value.orgId };
    if ('ownerName' in owner && !owner.ownerName) return;

    this.error.set(null);
    try {
      const saved = this.service.add({ plate, name: value.name.trim(), owner });
      directive.resetForm();
      this.belongsToChanged('owner');
      await saved;
    } catch {
      this.error.set('Could not save. Try again.');
    }
  }
}
