import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSelect, MatOption } from '@angular/material/select';
import { catchError, of, startWith } from 'rxjs';
import { AccountsService } from '../accounts/accounts.service';
import { AuthService } from '../auth/auth.service';
import { OrgsService } from '../orgs/orgs.service';
import { VansService } from '../vans/vans.service';
import {
  Audience,
  BroadcastDraft,
  MessageType,
  audienceLabels,
  audienceUids,
  audiences,
  bodyMax,
  draftError,
  messageTypes,
  titleMax,
  typeLabels,
} from './broadcast';
import { BroadcastService } from './broadcast.service';

/** No family accounts known yet for the chosen van. */
const noRiders: string[] = [];

@Component({
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButton,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MatSuffix,
  ],
  selector: 'app-broadcast-page',
  styleUrl: './broadcast-page.scss',
  templateUrl: './broadcast-page.html',
})
export class BroadcastPage {
  private readonly service = inject(BroadcastService);
  private readonly auth = inject(AuthService);

  protected readonly types = messageTypes;
  protected readonly typeLabels = typeLabels;
  protected readonly audiences = audiences;
  protected readonly audienceLabels = audienceLabels;
  protected readonly titleMax = titleMax;
  protected readonly bodyMax = bodyMax;

  protected readonly form = new FormGroup({
    type: new FormControl<MessageType>('update', { nonNullable: true }),
    audience: new FormControl<Audience>('both', { nonNullable: true }),
    orgId: new FormControl('', { nonNullable: true }),
    vanId: new FormControl('', { nonNullable: true }),
    title: new FormControl('', { nonNullable: true }),
    body: new FormControl('', { nonNullable: true }),
    link: new FormControl('', { nonNullable: true }),
  });
  private readonly draft = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    {
      requireSync: true,
    },
  );

  /** Undefined while loading, null when it could not be read. */
  protected readonly orgs = toSignal(inject(OrgsService).orgs$.pipe(catchError(() => of(null))));
  private readonly vans = toSignal(inject(VansService).vans$.pipe(catchError(() => of(null))));
  private readonly accounts = toSignal(
    inject(AccountsService).accounts$.pipe(catchError(() => of(null))),
  );
  protected readonly history = toSignal(this.service.broadcasts$.pipe(catchError(() => of(null))));

  /** The vans to choose from: those of the chosen organisation. */
  protected readonly vanChoices = computed(() => {
    const orgId = this.draft().orgId;
    return (this.vans() ?? []).filter((van) => !orgId || van.orgId === orgId);
  });

  private readonly riders = signal<string[]>(noRiders);
  private readonly ridersLoaded = signal<string>('');

  protected readonly error = signal<string | null>(null);
  protected readonly confirming = signal(false);
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);

  /** The accounts this would reach, or null while the numbers load. */
  protected readonly reach = computed<number | null>(() => {
    const accounts = this.accounts();
    const { audience, orgId, vanId } = this.draft();
    if (!accounts) return null;
    if (vanId && this.ridersLoaded() !== vanId) return null;
    const van = (this.vans() ?? []).find((v) => v.id === vanId);
    return audienceUids({
      accounts,
      audience: audience ?? 'both',
      orgId: orgId ?? '',
      vanId: vanId ?? '',
      vanOrgId: van?.orgId ?? null,
      vanRiderUids: this.riders(),
    }).length;
  });

  constructor() {
    // Choosing another organisation drops a van that does not belong to it
    effect(() => {
      const vanId = this.draft().vanId;
      if (vanId && !this.vanChoices().some((van) => van.id === vanId)) {
        this.form.controls.vanId.setValue('');
      }
    });
    // A narrowing to one van needs that van's families
    effect(() => {
      const vanId = this.draft().vanId ?? '';
      if (!vanId) return;
      this.service
        .riderAccounts(vanId)
        .then((uids) => {
          if (this.form.getRawValue().vanId === vanId) {
            this.riders.set(uids);
            this.ridersLoaded.set(vanId);
          }
        })
        .catch(() => this.error.set('Could not count the families of this van.'));
    });
  }

  protected review(): void {
    this.sent.set(false);
    const problem = draftError(this.form.getRawValue() as BroadcastDraft);
    this.error.set(problem);
    if (problem) return;
    if (this.reach() === 0) {
      this.error.set('Nobody would receive this. Change who it is for.');
      return;
    }
    this.confirming.set(true);
  }

  protected async send(): Promise<void> {
    const state = this.auth.state();
    if (state.status !== 'signedIn' || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.service.send(this.form.getRawValue() as BroadcastDraft, state.profile.uid);
      this.form.patchValue({ title: '', body: '', link: '' });
      this.confirming.set(false);
      this.sent.set(true);
    } catch {
      this.error.set('Could not send. Nothing was sent.');
    } finally {
      this.busy.set(false);
    }
  }

  protected orgName(id: string | null): string {
    return (this.orgs() ?? []).find((org) => org.id === id)?.name ?? 'an organisation';
  }

  protected vanName(id: string | null): string {
    const van = (this.vans() ?? []).find((v) => v.id === id);
    return van ? van.plate || van.name : 'a van';
  }
}
