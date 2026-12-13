import { Injectable, inject } from '@angular/core';
import { getDatabase, push, ref, update } from 'firebase/database';
import { Observable, combineLatest, map, of } from 'rxjs';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { databaseValue } from '../../shared/firebase/database-value';
import { records, text } from '../../shared/firebase/records';
import {
  Destination,
  DestinationDetails,
  Point,
  Trip,
  addWrites,
  moveWrites,
  removeWrites,
} from './destination';
import { NewVan, newVanWrites, parseVans } from './van';

@Injectable({ providedIn: 'root' })
export class VansService {
  private readonly database = getDatabase(inject(FIREBASE_APP));

  readonly vans$ = databaseValue(ref(this.database, 'vans')).pipe(map(parseVans));

  /** The destination of each passenger registered on the van. */
  passengers$(vanId: string): Observable<(string | null)[]> {
    return databaseValue(ref(this.database, `passengers/${vanId}`)).pipe(
      map((value) => records(value).map(([, record]) => text(record['destinationId']))),
    );
  }

  /** Seats taken, by van. The rules only allow reading one van at a time. */
  seatsTaken$(vanIds: string[]): Observable<Record<string, number>> {
    if (!vanIds.length) return of({});
    return combineLatest(
      vanIds.map((id) => this.passengers$(id).pipe(map((list) => [id, list.length] as const))),
    ).pipe(map((entries) => Object.fromEntries(entries)));
  }

  add(van: NewVan): Promise<void> {
    const vanId = push(ref(this.database, 'vans')).key!;
    const orgId = push(ref(this.database, 'orgs')).key!;
    return update(ref(this.database), newVanWrites(van, vanId, orgId));
  }

  /** `update`, so the start point and destinations set by the driver survive. */
  edit(
    vanId: string,
    changes: { plate: string; name: string; maxPassengers: number | null },
  ): Promise<void> {
    return this.updateVan(vanId, changes);
  }

  setStart(vanId: string, point: Point): Promise<void> {
    return this.updateVan(vanId, { start: { label: 'Van start', ...point } });
  }

  addDestination(
    vanId: string,
    morning: Destination[],
    details: DestinationDetails,
  ): Promise<void> {
    const id = push(ref(this.database, `vans/${vanId}/destinations`)).key!;
    return this.updateVan(vanId, addWrites(morning, id, details));
  }

  editDestination(vanId: string, id: string, details: DestinationDetails): Promise<void> {
    return update(ref(this.database, `vans/${vanId}/destinations/${id}`), details);
  }

  moveDestination(vanId: string, morning: Destination[], trip: Trip, id: string, step: -1 | 1) {
    return this.updateVan(vanId, moveWrites(morning, trip, id, step));
  }

  removeDestination(vanId: string, morning: Destination[], id: string): Promise<void> {
    return this.updateVan(vanId, removeWrites(morning, id));
  }

  private updateVan(vanId: string, writes: object): Promise<void> {
    return update(ref(this.database, `vans/${vanId}`), writes);
  }
}
