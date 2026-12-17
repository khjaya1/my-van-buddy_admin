import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { Login } from './login';

describe('Login', () => {
  it('asks for a valid number and a password without calling Firebase', async () => {
    const signIn = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { signIn, notice: signal(null) } }],
    });
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    page.querySelector('button')?.click();
    await fixture.whenStable();

    expect(page.textContent).toContain('Enter a valid phone number');
    expect(page.textContent).toContain('Enter your password');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('says who to ask about a forgotten password', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { signIn: vi.fn(), notice: signal(null) } }],
    });
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    [...page.querySelectorAll('button')]
      .find((button) => button.textContent?.includes('Forgot password?'))
      ?.click();
    await fixture.whenStable();

    expect(page.textContent).toContain('Contact your transport manager');
  });
});
