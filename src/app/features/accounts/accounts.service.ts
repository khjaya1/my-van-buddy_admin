import { Injectable, inject } from '@angular/core';
import { FirebaseError, initializeApp } from 'firebase/app';
import {
  Auth,
  createUserWithEmailAndPassword,
  inMemoryPersistence,
  initializeAuth,
  signOut,
} from 'firebase/auth';
import { get, getDatabase, ref, update } from 'firebase/database';
import { map } from 'rxjs';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { firebaseConfig } from '../../shared/firebase/firebase-config';
import { databaseValue } from '../../shared/firebase/database-value';
import { loginEmail } from '../auth/phone';
import {
  AccountError,
  NewAccount,
  accountWrites,
  orphanedAccountMessage,
  parseAccounts,
  temporaryPassword,
} from './account';

@Injectable({ providedIn: 'root' })
export class AccountsService {
  private readonly database = getDatabase(inject(FIREBASE_APP));
  private secondAuth: Auth | null = null;

  readonly accounts$ = databaseValue(ref(this.database, 'users')).pipe(map(parseAccounts));

  /** Creates the sign-in account and its records. Returns the temporary password. */
  async create(account: NewAccount): Promise<string> {
    const { phone } = account;
    if ((await get(ref(this.database, `phoneIndex/${phone}`))).exists()) {
      throw new AccountError('This number already has an account.');
    }

    const password = temporaryPassword();
    const uid = await this.createSignIn(phone, password);
    try {
      await update(ref(this.database), accountWrites(account, uid));
    } catch {
      throw new AccountError(orphanedAccountMessage(phone));
    }
    return password;
  }

  /** On a second Firebase app, so that the admin stays signed in. */
  private async createSignIn(phone: string, password: string): Promise<string> {
    this.secondAuth ??= initializeAuth(initializeApp(firebaseConfig, 'accounts'), {
      persistence: inMemoryPersistence,
    });
    try {
      const { user } = await createUserWithEmailAndPassword(
        this.secondAuth,
        loginEmail(phone),
        password,
      );
      await signOut(this.secondAuth);
      return user.uid;
    } catch (error) {
      if (error instanceof FirebaseError && error.code === 'auth/email-already-in-use') {
        throw new AccountError(orphanedAccountMessage(phone));
      }
      throw error;
    }
  }
}
