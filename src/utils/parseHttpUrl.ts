/** A pasted link that parsed as http(s), and a readable name for it. */
export interface HttpLink {
  /** The URL as the browser normalises it. */
  url: string;
  /** The host without "www.", e.g. "feeds.example.com". */
  host: string;
}

/** Parses what the user pasted as an http or https URL. Null for anything else. */
export const parseHttpUrl = (value: string): HttpLink | null => {
  if (!URL.canParse(value.trim())) return null;
  const url = new URL(value.trim());
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  return { url: url.href, host: url.hostname.replace(/^www\./, '') };
};
