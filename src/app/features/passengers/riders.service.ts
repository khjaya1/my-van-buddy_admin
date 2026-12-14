import { Injectable, inject } from '@angular/core';
import { get, getDatabase, push, ref, update } from 'firebase/database';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { text } from '../../shared/firebase/records';
import { AccountError, orphanedAccountMessage, temporaryPassword } from '../accounts/account';
import { AccountsService } from '../accounts/accounts.service';
import { Van } from '../vans/van';
import { Rider, RiderDetails, addRiderWrites, moveRiderWrites, removeRiderWrites } from './rider';

export interface Parent {
  /** Already normalised. */
  phone: string;
  /** Used only when the number is new. */
  name: string;
}

@Injectable({ providedIn: 'root' })
export class RidersService {
  private readonly database = getDatabase(inject(FIREBASE_APP));
  private readonly accounts = inject(AccountsService);

  /**
   * Adds a rider to the parent's account, creating the account for a new phone
   * number. Returns the temporary password of a new account.
   */
  async add(
    van: Van,
    riders: Rider[],
    details: RiderDetails,
    parent: Parent,
  ): Promise<string | null> {
    const riderId = push(ref(this.database, `passengers/${van.id}`)).key!;
    const existing = await get(ref(this.database, `phoneIndex/${parent.phone}`));

    if (existing.exists()) {
      const uid = String(existing.val());
      const role = await get(ref(this.database, `users/${uid}/role`));
      if (role.val() !== 'passenger') {
        throw new AccountError('This number belongs to a driver or staff account.');
      }
      const linked = await get(ref(this.database, `access/${uid}/${van.id}`));
      await update(
        ref(this.database),
        addRiderWrites(van.id, riderId, riders, details, uid, linked.exists()),
      );
      return null;
    }

    if (!text(parent.name)?.trim()) {
      throw new AccountError("This number is new. Enter the parent's name.");
    }
    const password = temporaryPassword();
    const uid = await this.accounts.createSignIn(parent.phone, password);
    try {
      await update(ref(this.database), {
        [`users/${uid}`]: {
          name: parent.name.trim(),
          phone: parent.phone,
          role: 'passenger',
          orgId: van.orgId,
          active: true,
          mustChangePassword: true,
        },
        [`phoneIndex/${parent.phone}`]: uid,
        ...addRiderWrites(van.id, riderId, riders, details, uid, false),
      });
    } catch {
      throw new AccountError(orphanedAccountMessage(parent.phone));
    }
    return password;
  }

  edit(vanId: string, riderId: string, details: RiderDetails): Promise<void> {
    return update(ref(this.database, `passengers/${vanId}/${riderId}`), details);
  }

  remove(vanId: string, riders: Rider[], rider: Rider): Promise<void> {
    return update(ref(this.database), removeRiderWrites(vanId, riders, rider));
  }

  move(vanId: string, riders: Rider[], id: string, step: -1 | 1): Promise<void> {
    return update(ref(this.database), moveRiderWrites(vanId, riders, id, step));
  }
}
