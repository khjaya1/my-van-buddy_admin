import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_KEY, ThemeService, nextChoice, parseChoice } from './theme.service';

describe('theme choice', () => {
  it('treats anything unknown as follow system', () => {
    expect(parseChoice(null)).toBe('system');
    expect(parseChoice('purple')).toBe('system');
    expect(parseChoice('dark')).toBe('dark');
    expect(parseChoice('light')).toBe('light');
  });

  it('cycles system, light, dark and back', () => {
    expect(nextChoice('system')).toBe('light');
    expect(nextChoice('light')).toBe('dark');
    expect(nextChoice('dark')).toBe('system');
  });
});

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
    TestBed.resetTestingModule();
  });

  it('follows the system when nothing is saved', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.choice()).toBe('system');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('applies and saves a choice', () => {
    const service = TestBed.inject(ThemeService);
    service.set('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(service.label()).toBe('Dark');
  });

  it('forgets the saved choice when back to follow system', () => {
    const service = TestBed.inject(ThemeService);
    service.set('light');
    service.set('system');
    expect(localStorage.getItem(THEME_KEY)).toBeNull();
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('opens with the saved choice', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    const service = TestBed.inject(ThemeService);
    expect(service.choice()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });
});
