import { FirebaseError } from 'firebase/app';

/** A message the user can act on. Never shows the raw error. */
export function authErrorMessage(error: unknown): string {
  switch (error instanceof FirebaseError ? error.code : '') {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Wrong phone number or password.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes.';
    case 'auth/network-request-failed':
      return 'No internet connection.';
    case 'auth/weak-password':
      return 'Choose a stronger password.';
    case 'auth/requires-recent-login':
      return 'Sign out, sign in again, then retry.';
    default:
      return 'Something went wrong. Try again.';
  }
}
