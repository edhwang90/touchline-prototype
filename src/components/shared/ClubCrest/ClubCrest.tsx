import './ClubCrest.scss';

/** Colour of a crest. "accent" marks a followed league, "strong" the Everything item. */
export type ClubCrestTone = 'neutral' | 'red' | 'indigo' | 'accent' | 'strong';

/** Props for ClubCrest. */
export interface ClubCrestProps {
  /** Short label, e.g. "LI" or "RMA". */
  code: string;
  /** Clubs are round, leagues are square. */
  kind: 'club' | 'league';
  tone?: ClubCrestTone;
  /** xs 18px (feed), sm 20px (league headings), md 22px (rail), lg 26px (match cards). */
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

/** A small lettered badge for a club or league. Decorative: the name always sits next to it. */
export const ClubCrest = ({ code, kind, tone = 'neutral', size = 'md' }: ClubCrestProps) => {
  return (
    <span
      aria-hidden="true"
      className={`club-crest club-crest-${kind} club-crest-${tone} club-crest-${size}`}
    >
      {code}
    </span>
  );
};
