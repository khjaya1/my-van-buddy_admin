import { Injectable, inject } from '@angular/core';
import {
  get,
  getDatabase,
  limitToLast,
  orderByKey,
  push,
  query,
  ref,
  serverTimestamp,
  set,
} from 'firebase/database';
import { map } from 'rxjs';
import { databaseValue } from '../../shared/firebase/database-value';
import { FIREBASE_APP } from '../../shared/firebase/firebase-app';
import { records, text } from '../../shared/firebase/records';
import { BroadcastDraft, parseBroadcasts, parseInbox } from './broadcast';

@Injectable({ providedIn: 'root' })
export class BroadcastService {
  private readonly database = getDatabase(inject(FIREBASE_APP));

  /** The latest 30 broadcasts, for admins. */
  readonly broadcasts$ = databaseValue(
    query(ref(this.database, 'broadcasts'), orderByKey(), limitToLast(30)),
  ).pipe(map(parseBroadcasts));

  /** A person's own messages: the latest 50. */
  inbox$(uid: string) {
    return databaseValue(
      query(ref(this.database, `inbox/${uid}`), orderByKey(), limitToLast(50)),
    ).pipe(map(parseInbox));
  }

  markRead(uid: string, id: string): Promise<void> {
    return set(ref(this.database, `inbox/${uid}/${id}/read`), true);
  }

  /** The accounts that have a rider on the van. */
  async riderAccounts(vanId: string): Promise<string[]> {
    const riders = (await get(ref(this.database, `passengers/${vanId}`))).val();
    return records(riders).flatMap(([, rider]) => text(rider['accountUid']) ?? []);
  }

  /**
   * Writes the broadcast; the server then puts it in each inbox and sends the
   * push. [by] must be the signed-in admin: the rules check it.
   */
  async send(draft: BroadcastDraft, by: string): Promise<void> {
    const key = push(ref(this.database, 'broadcasts')).key;
    if (!key) throw new Error('No key for the broadcast');
    const link = draft.link.trim();
    await set(ref(this.database, `broadcasts/${key}`), {
      type: draft.type,
      audience: draft.audience,
      title: draft.title.trim(),
      body: draft.body.trim(),
      ...(link ? { link } : {}),
      ...(draft.vanId ? { vanId: draft.vanId } : draft.orgId ? { orgId: draft.orgId } : {}),
      by,
      at: serverTimestamp(),
    });
  }
}
