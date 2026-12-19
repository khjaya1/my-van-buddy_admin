import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { catchError, of, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { InboxMessage, typeLabels } from './broadcast';
import { BroadcastService } from './broadcast.service';

/** The messages an admin has sent to this person, newest first. */
@Component({
  imports: [DatePipe, MatButton],
  selector: 'app-messages',
  styleUrl: './messages.scss',
  templateUrl: './messages.html',
})
export class Messages {
  private readonly auth = inject(AuthService);
  private readonly service = inject(BroadcastService);

  protected readonly typeLabels = typeLabels;
  private readonly uid = computed(() => {
    const state = this.auth.state();
    return state.status === 'signedIn' ? state.profile.uid : null;
  });
  /** Undefined while loading, null when it could not be read. */
  protected readonly messages = toSignal(
    toObservable(this.uid).pipe(
      switchMap((uid) => (uid ? this.service.inbox$(uid) : of([]))),
      catchError(() => of(null)),
    ),
  );
  protected readonly open = signal<string | null>(null);

  /** Opens or closes a message; opening an unread one marks it read. */
  protected toggle(message: InboxMessage): void {
    const opening = this.open() !== message.id;
    this.open.set(opening ? message.id : null);
    const uid = this.uid();
    if (opening && uid && !message.read) {
      this.service.markRead(uid, message.id).catch(() => undefined);
    }
  }
}
