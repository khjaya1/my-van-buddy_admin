import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-home',
  template: `
    @if (profile(); as user) {
      <h1>Welcome, {{ user.name }}</h1>
      <p>Signed in as {{ user.role }}.</p>
    }
  `,
})
export class Home {
  private readonly state = inject(AuthService).state;
  protected readonly profile = computed(() => {
    const state = this.state();
    return state.status === 'signedIn' ? state.profile : null;
  });
}
