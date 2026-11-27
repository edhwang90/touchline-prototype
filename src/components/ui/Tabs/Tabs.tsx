import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import './Tabs.scss';

/** One tab. */
export interface TabItem<T extends string> {
  value: T;
  label: string;
  /** Shown after the label in mono, e.g. a match count. */
  count?: number;
}

/** Props for Tabs. */
export interface TabsProps<T extends string> {
  /** Accessible name of the tab list. */
  label: string;
  tabs: ReadonlyArray<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  /** The selected tab's panel. */
  children: ReactNode;
  /** "segmented" (default) fills a shaded bar. "pill" is a row of separate tabs that wraps. */
  variant?: 'segmented' | 'pill';
}

/** A segmented tab list and its panel. Arrow keys, Home and End move between tabs. */
export const Tabs = <T extends string>({
  label,
  tabs,
  value,
  onChange,
  children,
  variant = 'segmented',
}: TabsProps<T>) => {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const tabId = (tab: T) => `${id}-tab-${tab}`;

  const onKeyDown = (event: KeyboardEvent) => {
    const index = tabs.findIndex((tab) => tab.value === value);
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + tabs.length) % tabs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? tabs.length - 1
              : -1;
    const nextTab = tabs[next];
    if (!nextTab) return;
    event.preventDefault();
    onChange(nextTab.value);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        className={variant === 'pill' ? 'tabs tabs-pill' : 'tabs'}
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab) => {
          const selected = tab.value === value;
          return (
            <button
              key={tab.value}
              id={tabId(tab.value)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${id}-panel`}
              tabIndex={selected ? 0 : -1}
              className={selected ? 'tabs-tab tabs-tab-selected' : 'tabs-tab'}
              onClick={() => onChange(tab.value)}
            >
              {tab.label}
              {tab.count !== undefined && <span className="tabs-count">{tab.count}</span>}
            </button>
          );
        })}
      </div>
      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={tabId(value)}>
        {children}
      </div>
    </>
  );
};
