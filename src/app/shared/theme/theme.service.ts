import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type ThemeChoice = 'system' | 'light' | 'dark';

export const THEME_KEY = 'theme';
const ORDER: readonly ThemeChoice[] = ['system', 'light', 'dark'];
const LABELS: Record<ThemeChoice, string> = {
  system: 'Follow system',
  light: 'Light',
  dark: 'Dark',
};

/** A saved value that is not one of the three choices means "follow the system". */
export function parseChoice(value: string | null): ThemeChoice {
  return value === 'light' || value === 'dark' ? value : 'system';
}

/** The next choice when the toolbar switch is pressed. */
export function nextChoice(choice: ThemeChoice): ThemeChoice {
  return ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length];
}

/**
 * Light, dark or follow the computer. The choice is kept in this browser only;
 * `html[data-theme]` selects the colours in `styles.scss` (no attribute = follow).
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;

  readonly choice = signal<ThemeChoice>(parseChoice(this.read()));
  readonly label = computed(() => LABELS[this.choice()]);

  constructor() {
    this.apply(this.choice());
  }

  cycle(): void {
    this.set(nextChoice(this.choice()));
  }

  set(choice: ThemeChoice): void {
    this.choice.set(choice);
    this.apply(choice);
    try {
      if (choice === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, choice);
    } catch {
      // Storage blocked: the choice lasts until the page is closed.
    }
  }

  private apply(choice: ThemeChoice): void {
    if (choice === 'system') delete this.root.dataset['theme'];
    else this.root.dataset['theme'] = choice;
  }

  private read(): string | null {
    try {
      return localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  }
}
