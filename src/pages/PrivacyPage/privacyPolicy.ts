/**
 * The privacy policy shown at /privacy. The owner supplies the real text: replace `paragraphs`
 * with it and set `isPlaceholder` to false, which also drops the placeholder notice.
 */
export const PRIVACY_POLICY: { isPlaceholder: boolean; paragraphs: readonly string[] } = {
  isPlaceholder: true,
  paragraphs: [
    'PLACEHOLDER. Touchline’s privacy policy hasn’t been written yet. It will say what Touchline stores about you, where it’s kept, who can see it, and how to delete it.',
  ],
};
