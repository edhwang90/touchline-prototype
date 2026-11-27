import './ClubCrest.scss';

/** Overrides the colour a crest's kind gives it: "strong" is the Everything item, which is neither. */
export type ClubCrestTone = 'strong';

/** Props for ClubCrest. */
export interface ClubCrestProps {
  /** Short label, e.g. "LI" or "RMA". */
  code: string;
  /** Clubs are round and indigo, leagues are square and green. */
  kind: 'club' | 'league';
  tone?: ClubCrestTone;
  /** xs 18px (feed), sm 20px (league headings), md 22px (rail), lg 26px (match cards). */
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

/** A small lettered badge for a club or league. Decorative: the name always sits next to it. */
export const ClubCrest = ({ code, kind, tone, size = 'md' }: ClubCrestProps) => {
  return (
    <span
      aria-hidden="true"
      className={`club-crest club-crest-${kind} club-crest-${size}${tone ? ` club-crest-${tone}` : ''}`}
    >
      {code}
    </span>
  );
};
