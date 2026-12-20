import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { AuthService, AuthState } from './features/auth/auth.service';

describe('App', () => {
  async function render(state: AuthState): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { state: signal(state) } }],
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the title and no sign-out button when signed out', async () => {
    const page = await render({ status: 'signedOut' });

    expect(page.querySelector('mat-toolbar')?.textContent).toContain('My Van Buddy Admin');
    expect(page.querySelector('button.sign-out')).toBeNull();
  });
});
