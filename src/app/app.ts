import { Component, computed, effect, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatToolbar } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './features/auth/auth.service';
import { InboxBell } from './features/broadcast/inbox-bell';
import { ThemeService } from './shared/theme/theme.service';

@Component({
  imports: [InboxBell, MatButton, MatToolbar, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly theme = inject(ThemeService);

  protected readonly title = 'My Van Buddy Admin';
  protected readonly state = this.auth.state;
  private readonly role = computed(() => {
    const state = this.state();
    return state.status === 'signedIn' ? state.profile.role : null;
  });
  protected readonly isAdmin = computed(() => this.role() === 'admin');
  protected readonly isManager = computed(() => this.role() === 'manager');
  protected readonly isStaff = computed(() => this.isAdmin() || this.role() === 'manager');

  constructor() {
    let wasSignedIn = false;
    // Leave protected pages when signed out, including when an account is disabled
    effect(() => {
      const status = this.state().status;
      if (status === 'signedIn') wasSignedIn = true;
      if (status === 'signedOut' && wasSignedIn) {
        wasSignedIn = false;
        void this.router.navigateByUrl('/login');
      }
    });
  }

  protected signOut(): Promise<void> {
    return this.auth.signOut();
  }
}
