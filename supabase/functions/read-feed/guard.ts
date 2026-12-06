// Fetches a feed URL that someone typed, refusing anything that could reach the function's own
// network (SSRF) or tie it up. Every check is pure apart from the fetch and DNS lookup it's handed,
// so the tests stub both.

/** Why a feed couldn't be read. Each one has one status code and one user-facing message. */
export type Failure =
  | { code: 'bad_request' }
  | { code: 'invalid_url' }
  | { code: 'not_allowed' }
  | { code: 'unresolved' }
  | { code: 'unreachable' }
  | { code: 'redirects' }
  | { code: 'http_status'; status: number }
  | { code: 'timeout' }
  | { code: 'too_large' }
  | { code: 'not_a_feed' };

/** A read that failed for a reason the caller can be told. */
export class FeedError extends Error {
  readonly failure: Failure;

  constructor(failure: Failure) {
    super(failure.code);
    this.failure = failure;
  }
}

/** The status code and the short message the app shows for a failure. */
export const describeFailure = (failure: Failure): { status: number; message: string } => {
  switch (failure.code) {
    case 'bad_request':
      return { status: 400, message: 'Send the feed URL as { "url": "…" }.' };
    case 'invalid_url':
      return { status: 400, message: 'Enter a feed URL that starts with http:// or https://.' };
    case 'not_allowed':
      return { status: 403, message: "That address isn't allowed." };
    case 'unresolved':
      return { status: 422, message: "Couldn't find that site." };
    case 'unreachable':
      return { status: 502, message: "Couldn't reach the feed." };
    case 'redirects':
      return { status: 502, message: 'The feed redirected too many times.' };
    case 'http_status':
      return { status: 502, message: `The feed answered HTTP ${failure.status}.` };
    case 'timeout':
      return { status: 504, message: 'The feed took too long to answer.' };
    case 'too_large':
      return { status: 502, message: 'The feed is too large.' };
    case 'not_a_feed':
      return { status: 422, message: "That isn't an RSS or Atom feed." };
  }
};

/** What went wrong, from anything a read threw. Network errors are "unreachable". */
export const toFailure = (error: unknown): Failure => {
  if (error instanceof FeedError) return error.failure;
  if (
    error instanceof DOMException &&
    (error.name === 'TimeoutError' || error.name === 'AbortError')
  ) {
    return { code: 'timeout' };
  }
  return { code: 'unreachable' };
};

const refuse = (failure: Failure): never => {
  throw new FeedError(failure);
};

// [first address, prefix length]. Everything that isn't the public internet.
const IPV4_BLOCKED: [string, number][] = [
  ['0.0.0.0', 8], // "this network", including the unspecified address
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local, including cloud metadata at 169.254.169.254
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // documentation
  ['192.88.99.0', 24], // 6to4 relay anycast
  ['192.168.0.0', 16], // private
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // documentation
  ['203.0.113.0', 24], // documentation
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved, including broadcast
];

// Only global unicast (2000::/3) is public. These parts of it aren't, or embed an IPv4 address.
const IPV6_PUBLIC: [string, number] = ['2000::', 3];
const IPV6_BLOCKED: [string, number][] = [
  ['2001::', 23], // IETF protocol assignments, including Teredo
  ['2001:db8::', 32], // documentation
  ['2002::', 16], // 6to4
  ['3fff::', 20], // documentation
];

const parseIpv4 = (text: string): number | null => {
  const parts = text.split('.');
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)) {
    return null;
  }
  return parts.reduce((n, p) => n * 256 + Number(p), 0);
};

const inIpv4Range = (ip: number, [first, bits]: [string, number]): boolean =>
  ip >>> (32 - bits) === (parseIpv4(first) ?? 0) >>> (32 - bits);

// Eight 16-bit groups, from any IPv6 notation: "::" and a trailing dotted IPv4 included.
const parseIpv6 = (text: string): number[] | null => {
  let rest = text.toLowerCase().replace(/%.*$/, '');
  let tail: number[] = [];
  const dotted = /^(.*:)(\d+\.\d+\.\d+\.\d+)$/.exec(rest);
  if (dotted) {
    const v4 = parseIpv4(dotted[2]);
    if (v4 === null) return null;
    tail = [v4 >>> 16, v4 & 0xffff];
    rest = dotted[1].endsWith('::') ? dotted[1] : dotted[1].slice(0, -1);
  }
  const halves = rest.split('::');
  if (halves.length > 2) return null;
  const groups = (part: string) => (part === '' ? [] : part.split(':'));
  const head = groups(halves[0]);
  const end = halves.length === 2 ? groups(halves[1]) : [];
  const missing = 8 - head.length - end.length - tail.length;
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null;
  const hex = [...head, ...Array<string>(missing).fill('0'), ...end];
  if (!hex.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return [...hex.map((g) => parseInt(g, 16)), ...tail];
};

const inIpv6Range = (ip: number[], [first, bits]: [string, number]): boolean => {
  const base = parseIpv6(first) ?? [];
  for (let i = 0; i < 8 && bits > 0; i++, bits -= 16) {
    const shift = Math.max(16 - bits, 0);
    if (ip[i] >>> shift !== base[i] >>> shift) return false;
  }
  return true;
};

/** True for any address that isn't on the public internet, and for text that isn't an address. */
export const isBlockedAddress = (address: string): boolean => {
  const v4 = parseIpv4(address);
  if (v4 !== null) return IPV4_BLOCKED.some((range) => inIpv4Range(v4, range));
  const v6 = parseIpv6(address);
  if (v6 === null) return true;
  return !inIpv6Range(v6, IPV6_PUBLIC) || IPV6_BLOCKED.some((range) => inIpv6Range(v6, range));
};

/**
 * Parses a URL someone typed, or throws a FeedError. Allows http(s) on ports 80 and 443 only, with
 * no username or password.
 */
export const checkUrl = (raw: string): URL => {
  const url =
    raw.length <= 2048 && URL.canParse(raw) ? new URL(raw) : refuse({ code: 'invalid_url' });
  if (url.protocol !== 'http:' && url.protocol !== 'https:') refuse({ code: 'invalid_url' });
  if (url.username || url.password) refuse({ code: 'not_allowed' });
  if (url.port !== '' && url.port !== '80' && url.port !== '443') refuse({ code: 'not_allowed' });
  return url;
};

/** Looks up a host's IPv4 and IPv6 addresses. Empty when it has none. */
export type Resolve = (host: string, signal: AbortSignal) => Promise<string[]>;

/** Throws a FeedError unless every address the host has, or the IP it is, is public. */
export const checkHost = async (
  hostname: string,
  resolve: Resolve,
  signal: AbortSignal,
): Promise<void> => {
  // The URL parser has already turned any IPv4 spelling (0x7f.1, 2130706433) into dotted form.
  const literal = hostname.startsWith('[')
    ? hostname.slice(1, -1)
    : parseIpv4(hostname) !== null
      ? hostname
      : null;
  const addresses = literal === null ? await resolve(hostname, signal) : [literal];
  signal.throwIfAborted();
  if (addresses.length === 0) refuse({ code: 'unresolved' });
  if (addresses.some(isBlockedAddress)) refuse({ code: 'not_allowed' });
};

/** DNS A and AAAA lookups. A host that has neither resolves to nothing. */
export const resolveHost: Resolve = async (host, signal) => {
  const lookups = await Promise.allSettled([
    Deno.resolveDns(host, 'A', { signal }),
    Deno.resolveDns(host, 'AAAA', { signal }),
  ]);
  signal.throwIfAborted();
  return lookups.flatMap((lookup) => (lookup.status === 'fulfilled' ? lookup.value : []));
};

/** What a read uses to reach the network, and its limits. Tests swap the fetch and lookup. */
export interface ReadDeps {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  resolve: Resolve;
  timeoutMs: number;
  maxBytes: number;
}

// The same generic User-Agent ingest-feeds sends: never the project's name or URL.
const USER_AGENT = 'Mozilla/5.0 (compatible; FeedReader/1.0)';
const MAX_REDIRECTS = 3;

/** The live network, a 10 s limit on the whole read, and at most 2 MB of body. */
export const LIVE: ReadDeps = {
  fetch: (url, init) => fetch(url, init),
  resolve: resolveHost,
  timeoutMs: 10_000,
  maxBytes: 2 * 1024 * 1024,
};

// A feed's root element, "rss" or "feed" (Atom), or undefined when the body isn't a feed.
const feedRoot = (head: string) => /<(rss|feed)[\s>]/.exec(head)?.[1];

/**
 * The start of a feed that was cut off, closed after its last whole item so it still parses:
 * up to the last `</item>` plus `</channel></rss>` for RSS, or the last `</entry>` plus `</feed>`
 * for Atom. Null when no whole item made it in.
 */
export const keepWholeItems = (head: string): string | null => {
  // The root decides, so an Atom entry quoting "</item>" in its content can't pick the RSS cut.
  const root = feedRoot(head);
  if (!root) return null;
  const [end, close] = root === 'rss' ? ['</item>', '</channel></rss>'] : ['</entry>', '</feed>'];
  const cut = head.lastIndexOf(end);
  return cut === -1 ? null : head.slice(0, cut + end.length) + close;
};

// Reads at most `maxBytes` of the body. A longer body goes to `cut` as its first `maxBytes`.
const readCapped = async (
  res: Response,
  maxBytes: number,
  cut: (head: string) => string,
): Promise<string> => {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    if (size + value.byteLength > maxBytes) {
      // Streaming decode holds back a character split at the cut instead of mangling it.
      text += decoder.decode(value.subarray(0, maxBytes - size), { stream: true });
      await reader.cancel();
      return cut(text);
    }
    size += value.byteLength;
    text += decoder.decode(value, { stream: true });
  }
};

// Podcast feeds list every episode and run to tens of MB, newest first, so a long feed keeps the
// whole items in its first `maxBytes` rather than failing. A long page that isn't a feed at all
// (a YouTube channel page, say) says so, not "too large".
const cutFeed = (head: string): string =>
  keepWholeItems(head) ?? refuse({ code: feedRoot(head) ? 'too_large' : 'not_a_feed' });

/**
 * Fetches a feed's text, or throws (a FeedError, or the timeout's DOMException; see `toFailure`).
 * Checks the URL and every address of its host before connecting, follows at most three redirects
 * and checks each one the same way, and stops at `timeoutMs`. It reads at most `maxBytes`, and
 * from a longer feed keeps only the whole items in them (see `keepWholeItems`).
 */
export const fetchFeedText = (raw: string, deps: ReadDeps = LIVE): Promise<string> =>
  fetchText(raw, deps, cutFeed);

/**
 * Fetches a web page's HTML with the same checks and limits as `fetchFeedText`. A page longer than
 * `maxBytes` keeps its first `maxBytes`, where an article's opening paragraphs are.
 */
export const fetchPageText = (raw: string, deps: ReadDeps = LIVE): Promise<string> =>
  fetchText(raw, deps, (head) => head);

// shortcut: fetch looks the host up again, so DNS that changes its answer between the check and the
// connect (rebinding) gets through. Pin the checked address if the runtime ever lets fetch take one.
const fetchText = async (
  raw: string,
  deps: ReadDeps,
  cut: (head: string) => string,
): Promise<string> => {
  const signal = AbortSignal.timeout(deps.timeoutMs);
  let url = checkUrl(raw);
  for (let hop = 0; ; hop++) {
    await checkHost(url.hostname, deps.resolve, signal);
    const res = await deps.fetch(url.href, {
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'manual',
      signal,
    });
    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location !== null) {
      await res.body?.cancel();
      if (hop === MAX_REDIRECTS) refuse({ code: 'redirects' });
      url = checkUrl(URL.parse(location, url)?.href ?? '');
      continue;
    }
    if (!res.ok) {
      await res.body?.cancel();
      refuse({ code: 'http_status', status: res.status });
    }
    return readCapped(res, deps.maxBytes, cut);
  }
};
