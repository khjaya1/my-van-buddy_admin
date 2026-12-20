import { Injectable, inject } from '@angular/core';
import { equalTo, getDatabase, orderByChild, query, ref } from 'firebase/database';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Observable, map, of } from 'rxjs';
import { databaseValue } from '../../shared/firebase/database-value';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { Account, parseAccounts } from '../accounts/account';
import { UserProfile } from '../auth/user-profile';

@Injectable({ providedIn: 'root' })
export class PasswordsService {
  private readonly app = inject(FIREBASE_APP);
  private readonly database = getDatabase(this.app);
  // The database's region, where the function runs
  private readonly functions = getFunctions(this.app, 'asia-southeast1');

  /** Every account for an admin; a manager may only ask for their organisation's. */
  accountsFor(profile: UserProfile): Observable<Account[]> {
    const users = ref(this.database, 'users');
    if (profile.role === 'admin') return databaseValue(users).pipe(map(parseAccounts));
    if (!profile.orgId) return of([]);
    return databaseValue(query(users, orderByChild('orgId'), equalTo(profile.orgId))).pipe(
      map(parseAccounts),
    );
  }

  /** Returns the temporary password. */
  async reset(uid: string): Promise<string> {
    const call = httpsCallable<{ uid: string }, { password: string }>(
      this.functions,
      'resetPassword',
    );
    return (await call({ uid })).data.password;
  }

  /** Returns the number as the server stored it (`+94…`). */
  async changePhone(uid: string, phone: string): Promise<string> {
    const call = httpsCallable<{ uid: string; phone: string }, { phone: string }>(
      this.functions,
      'changePhone',
    );
    return (await call({ uid, phone })).data.phone;
  }
}
