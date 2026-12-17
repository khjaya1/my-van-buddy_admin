import { Account } from '../accounts/account';
import { UserProfile } from '../auth/user-profile';

/**
 * Whose password this person may reset. Only a guide for the page: the
 * `resetPassword` function decides.
 */
export function resettable(accounts: Account[], staff: UserProfile): Account[] {
  return accounts
    .filter((account) => {
      if (account.uid === staff.uid) return false;
      if (staff.role === 'admin') return true;
      return (
        staff.role === 'manager' &&
        account.orgId === staff.orgId &&
        account.role !== 'admin' &&
        account.role !== 'manager'
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** By part of a name, or of a number however it is typed. */
export function findAccounts(accounts: Account[], search: string): Account[] {
  const words = search.trim().toLowerCase();
  if (!words) return accounts;
  // A local number's leading 0 is not in the stored +94 form
  const digits = /^[\d\s+-]+$/.test(words) ? words.replace(/\D/g, '').replace(/^0/, '') : '';
  return accounts.filter(
    (account) =>
      account.name.toLowerCase().includes(words) ||
      (digits !== '' && account.phone.replace(/\D/g, '').includes(digits)),
  );
}
