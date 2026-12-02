import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type ThemeChoice = 'light' | 'dark';

const STORAGE_KEY = 'devchronicle-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly stored = signal<ThemeChoice | null>(this.readStored());
  private readonly system = signal<ThemeChoice>(this.readSystem());

  /** Tema visible: la elección guardada, o la del sistema si todavía no hay una. */
  readonly theme = computed(() => this.stored() ?? this.system());

  constructor() {
    this.paint(this.theme(), this.stored() !== null);
    this.media()?.addEventListener('change', (event) => {
      this.system.set(event.matches ? 'dark' : 'light');
      if (this.stored() === null) this.paint(this.system(), false);
    });
  }

  choose(theme: ThemeChoice): void {
    this.stored.set(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Modo privado: el tema se aplica igual, solo que no se recuerda.
    }
    this.paint(theme, true);
  }

  private paint(theme: ThemeChoice, explicit: boolean): void {
    const root = this.document.documentElement;
    if (explicit) root.dataset['theme'] = theme;
    else delete root.dataset['theme'];
    this.document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0d131a' : '#e6e9e2');
  }

  private readStored(): ThemeChoice | null {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === 'light' || stored === 'dark' ? stored : null;
    } catch {
      return null;
    }
  }

  private readSystem(): ThemeChoice {
    return this.media()?.matches ? 'dark' : 'light';
  }

  private media(): MediaQueryList | null {
    if (typeof matchMedia !== 'function') return null;
    return matchMedia('(prefers-color-scheme: dark)');
  }
}
