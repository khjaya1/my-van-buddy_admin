import { Component, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { unreadCount } from './broadcast';
import { BroadcastService } from './broadcast.service';

/** The bell in the toolbar: opens the messages, counting the unread ones. */
@Component({
  imports: [RouterLink],
  selector: 'app-inbox-bell',
  styleUrl: './inbox-bell.scss',
  template: `
    <a class="bell" routerLink="/messages" [attr.aria-label]="label()">
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"
        />
      </svg>
      @if (unread() > 0) {
        <span class="badge">{{ unread() }}</span>
      }
    </a>
  `,
})
export class InboxBell {
  private readonly auth = inject(AuthService);
  private readonly service = inject(BroadcastService);

  private readonly uid = computed(() => {
    const state = this.auth.state();
    return state.status === 'signedIn' ? state.profile.uid : null;
  });
  private readonly messages = toSignal(
    toObservable(this.uid).pipe(
      switchMap((uid) => (uid ? this.service.inbox$(uid) : of([]))),
      catchError(() => of([])),
    ),
    { initialValue: [] },
  );

  protected readonly unread = computed(() => unreadCount(this.messages()));
  protected readonly label = computed(() =>
    this.unread() > 0 ? `Messages, ${this.unread()} unread` : 'Messages',
  );
}
