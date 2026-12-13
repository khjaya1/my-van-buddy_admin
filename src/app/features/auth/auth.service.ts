import { Injectable, inject, signal } from '@angular/core';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { Unsubscribe, getDatabase, onValue, ref, set } from 'firebase/database';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { loginEmail } from './phone';
import { UserProfile, parseUserProfile, portalAccessError } from './user-profile';

export type AuthState =
  { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; profile: UserProfile };

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly app = inject(FIREBASE_APP);
  private readonly auth = getAuth(this.app);
  private readonly database = getDatabase(this.app);
  private readonly currentState = signal<AuthState>({ status: 'loading' });
  private readonly currentNotice = signal<string | null>(null);
  private stopProfile: Unsubscribe | null = null;

  readonly state = this.currentState.asReadonly();
  /** Why the last account was signed out by the portal. */
  readonly notice = this.currentNotice.asReadonly();

  constructor() {
    onAuthStateChanged(this.auth, (user) => {
      this.stopProfile?.();
      this.stopProfile = null;
      if (!user) {
        this.currentState.set({ status: 'signedOut' });
        return;
      }
      this.currentState.set({ status: 'loading' });
      this.stopProfile = onValue(
        ref(this.database, `users/${user.uid}`),
        (snapshot) => {
          const profile = parseUserProfile(user.uid, snapshot.val());
          const error = portalAccessError(profile);
          if (profile && !error) {
            this.currentState.set({ status: 'signedIn', profile });
          } else {
            this.reject(error);
          }
        },
        () => this.reject('Could not load your account. Try again.'),
      );
    });
  }

  /** `phone` must already be normalised. */
  async signIn(phone: string, password: string): Promise<void> {
    this.currentNotice.set(null);
    await signInWithEmailAndPassword(this.auth, loginEmail(phone), password);
  }

  async changePassword(newPassword: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) throw new Error('Not signed in');
    await updatePassword(user, newPassword);
    await set(ref(this.database, `users/${user.uid}/mustChangePassword`), false);
  }

  signOut(): Promise<void> {
    return signOut(this.auth);
  }

  private reject(reason: string | null): void {
    this.currentNotice.set(reason);
    void this.signOut();
  }
}
