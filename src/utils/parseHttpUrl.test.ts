import { describe, expect, it } from 'vitest';
import { parseHttpUrl } from './parseHttpUrl';

describe('parseHttpUrl', () => {
  it('names a link after its host, without www', () => {
    expect(parseHttpUrl('  https://www.newfeed.example/rss  ')).toEqual({
      url: 'https://www.newfeed.example/rss',
      host: 'newfeed.example',
    });
  });

  it('accepts plain http', () => {
    expect(parseHttpUrl('http://feeds.example.com/pod.xml')?.host).toBe('feeds.example.com');
  });

  it('rejects text that isn’t a URL, and other protocols', () => {
    expect(parseHttpUrl('not a feed')).toBeNull();
    expect(parseHttpUrl('newfeed.example/rss')).toBeNull();
    expect(parseHttpUrl('ftp://files.example/feed.xml')).toBeNull();
    expect(parseHttpUrl('javascript:alert(1)')).toBeNull();
  });
});
