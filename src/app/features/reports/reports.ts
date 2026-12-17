import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { catchError, from, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import {
  ReportTrip,
  countRiders,
  isoDate,
  markTime,
  reportCsv,
  statusText,
  summarize,
} from './report';
import { ReportsService } from './reports.service';

function daysAgo(days: number): string {
  const today = new Date();
  return isoDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days));
}

/** Past trips of one van or all of them, on screen and as CSV. */
@Component({
  imports: [MatButton, MatFormField, MatInput, MatLabel, MatOption, MatSelect],
  selector: 'app-reports',
  styleUrl: './reports.scss',
  templateUrl: './reports.html',
})
export class Reports {
  private readonly service = inject(ReportsService);
  private readonly state = inject(AuthService).state;

  protected readonly from = signal(daysAgo(6));
  protected readonly to = signal(daysAgo(0));
  /** Empty for all of them. */
  protected readonly vanId = signal('');
  protected readonly open = signal<string | null>(null);

  private readonly profile = computed(() => {
    const state = this.state();
    return state.status === 'signedIn' ? state.profile : null;
  });

  /** Undefined while loading, null when they could not be read. */
  protected readonly vans = toSignal(
    toObservable(this.profile).pipe(
      switchMap((profile) =>
        profile ? this.service.vansFor(profile).pipe(catchError(() => of(null))) : of([]),
      ),
    ),
  );

  private readonly wanted = computed(() => {
    const vanId = this.vanId();
    const vans = this.vans()?.filter((van) => !vanId || van.id === vanId);
    return { vans, from: this.from(), to: this.to() };
  });

  /** Undefined while loading, null when they could not be read. */
  protected readonly trips = toSignal(
    toObservable(this.wanted).pipe(
      switchMap(({ vans, from: first, to: last }) => {
        if (!vans || !first || !last) return of(undefined);
        return from(this.service.trips(vans, first, last)).pipe(
          catchError(() => of(null)),
          // Clear the old report while the new one loads
          startWith(undefined),
        );
      }),
    ),
  );

  protected readonly summary = computed(() => summarize(this.trips() ?? []));
  protected readonly statusText = statusText;
  protected readonly markTime = markTime;
  protected readonly count = countRiders;

  protected dateIn(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected toggle(trip: ReportTrip): void {
    const id = trip.van + trip.key;
    this.open.update((open) => (open === id ? null : id));
  }

  protected download(trips: ReportTrip[]): void {
    // The byte order mark makes Excel read names that are not in English
    const file = new Blob(['﻿', reportCsv(trips)], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `trips-${this.from()}-to-${this.to()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }
}
