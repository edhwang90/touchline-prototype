import type { ReactNode } from 'react';
import './SettingsSection.scss';

/** Props for SettingsSection. */
export interface SettingsSectionProps {
  /** The anchor the settings nav links to, e.g. "sources". */
  id: string;
  title: string;
  intro: string;
  children: ReactNode;
}

/** One section of the Settings page: a heading the nav links to, a line about it, then its controls. */
export const SettingsSection = ({ id, title, intro, children }: SettingsSectionProps) => {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="settings-section">
      <h2 id={`${id}-title`} className="settings-section-title">
        {title}
      </h2>
      <p className="settings-section-intro">{intro}</p>
      {children}
    </section>
  );
};
