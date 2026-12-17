import { Injectable, inject } from '@angular/core';
import {
  endAt,
  equalTo,
  get,
  getDatabase,
  orderByChild,
  orderByKey,
  query,
  ref,
  startAt,
} from 'firebase/database';
import { Observable, map, of } from 'rxjs';
import { databaseValue } from '../../shared/firebase/database-value';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { UserProfile } from '../auth/user-profile';
import { Van, parseVans } from '../vans/van';
import { ReportTrip, newestFirst, parseTrips } from './report';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly database = getDatabase(inject(FIREBASE_APP));

  /** Every van for an admin; a manager may only ask for their organisation's. */
  vansFor(profile: UserProfile): Observable<Van[]> {
    const vans = ref(this.database, 'vans');
    if (profile.role === 'admin') return databaseValue(vans).pipe(map(parseVans));
    if (!profile.orgId) return of([]);
    return databaseValue(query(vans, orderByChild('orgId'), equalTo(profile.orgId))).pipe(
      map(parseVans),
    );
  }

  /** The vans' trips between two dates, both `yyyy-mm-dd` and both included. */
  async trips(vans: Van[], from: string, to: string): Promise<ReportTrip[]> {
    const perVan = await Promise.all(
      vans.map(async (van) => {
        // Trip keys start with the date; `~` sorts after anything that follows it
        const range = query(
          ref(this.database, `trips/${van.id}`),
          orderByKey(),
          startAt(from),
          endAt(`${to}~`),
        );
        return parseTrips((await get(range)).val(), van.plate || van.name);
      }),
    );
    return newestFirst(perVan.flat());
  }
}
