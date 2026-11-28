import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  // A guest's session and tables live in localStorage, so each test starts with none.
  localStorage.clear();
});

// jsdom has <dialog> but not showModal/close. Toggle `open` and fire "close" like a browser does.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};

// jsdom has no CSS.supports, which Highcharts calls when it loads. Report every feature missing.
Object.defineProperty(window, 'CSS', {
  writable: true,
  value: { ...window.CSS, supports: () => false },
});

// jsdom has no matchMedia. Report "no match" for every query (light theme, no reduced motion).
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(() => false),
  })),
});
