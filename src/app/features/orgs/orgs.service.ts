import { Injectable, inject } from '@angular/core';
import { getDatabase, push, ref, set, update } from 'firebase/database';
import { map } from 'rxjs';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { databaseValue } from '../../shared/firebase/database-value';
import { parseOrgs } from './org';

@Injectable({ providedIn: 'root' })
export class OrgsService {
  private readonly database = getDatabase(inject(FIREBASE_APP));

  readonly orgs$ = databaseValue(ref(this.database, 'orgs')).pipe(map(parseOrgs));

  add(name: string): Promise<void> {
    return set(push(ref(this.database, 'orgs')), { name, type: 'company' });
  }

  rename(id: string, name: string): Promise<void> {
    return update(ref(this.database, `orgs/${id}`), { name });
  }
}
