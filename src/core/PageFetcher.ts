import { lookup } from 'node:dns/promises';
import net from 'node:net';
import { isSafePublicUrl } from './ResearchSetup.js';

export interface FetchedPage {
  url: string;
  title: string;
  description: string;
  text: string;
}

export interface PageFetcherConfig {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  customFetch?: typeof fetch;
  /** Skips DNS resolution checks (used by tests with mocked fetch). */
  skipDnsCheck?: boolean;
}

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 CompetitorAutopsy/1.0';

/**
 * Fetches public web pages with SSRF protection: every hop (including redirects)
 * must be a public http(s) URL whose hostname resolves only to public IP addresses.
 */
export class PageFetcher {
  private timeoutMs: number;
  private maxBytes: number;
  private maxRedirects: number;
  private fetchFn: typeof fetch;
  private skipDnsCheck: boolean;

  constructor(config?: PageFetcherConfig) {
    this.timeoutMs = config?.timeoutMs || 12000;
    this.maxBytes = config?.maxBytes || 2_000_000;
    this.maxRedirects = config?.maxRedirects ?? 4;
    this.fetchFn = config?.customFetch || fetch;
    this.skipDnsCheck = config?.skipDnsCheck ?? Boolean(config?.customFetch);
  }

  async fetchPage(startUrl: string): Promise<FetchedPage> {
    let url = startUrl;

    for (let hop = 0; hop <= this.maxRedirects; hop++) {
      await this.assertSafe(url);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);
      let response: Response;
      try {
        response = await this.fetchFn(url, {
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent': USER_AGENT,
            Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
            'Accept-Language': 'en-US,en;q=0.9',
          },
        });
      } catch (err: any) {
        clearTimeout(timeoutId);
        if (err?.name === 'AbortError') {
          throw new Error(`Request timed out after ${this.timeoutMs}ms`);
        }
        throw new Error(`Network error: ${err?.message || 'fetch failed'}`);
      }

      if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
        clearTimeout(timeoutId);
        url = new URL(response.headers.get('location')!, url).toString();
        continue;
      }

      try {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const contentType = response.headers.get('content-type') || '';
        if (contentType && !/text\/html|application\/xhtml|text\/plain/i.test(contentType)) {
          throw new Error(`Unsupported content type: ${contentType.split(';')[0]}`);
        }
        const html = await this.readCapped(response);
        return { url, ...extractReadableText(html) };
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          throw new Error(`Request timed out after ${this.timeoutMs}ms`);
        }
        throw err;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    throw new Error('Too many redirects');
  }

  private async assertSafe(url: string) {
    if (!isSafePublicUrl(url)) {
      throw new Error('Blocked unsafe URL (non-public host or protocol)');
    }
    if (this.skipDnsCheck) return;

    const hostname = new URL(url).hostname.replace(/^\[|\]$/g, '');
    const addresses = net.isIP(hostname)
      ? [{ address: hostname }]
      : await lookup(hostname, { all: true }).catch(() => {
          throw new Error(`DNS lookup failed for ${hostname}`);
        });

    for (const { address } of addresses) {
      if (isPrivateAddress(address)) {
        throw new Error(`Blocked: ${hostname} resolves to a private address`);
      }
    }
  }

  private async readCapped(response: Response): Promise<string> {
    if (!response.body) return await response.text();
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > this.maxBytes) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    return new TextDecoder('utf-8').decode(Buffer.concat(chunks));
  }
}

export function isPrivateAddress(address: string): boolean {
  const ip = address.toLowerCase();
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  if (ip.startsWith('::ffff:')) {
    return isPrivateAddress(ip.slice(7));
  }
  return (
    ip === '::' ||
    ip === '::1' ||
    ip.startsWith('fc') ||
    ip.startsWith('fd') ||
    ip.startsWith('fe80')
  );
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  euro: '€',
  pound: '£',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

export function extractReadableText(html: string): { title: string; description: string; text: string } {
  const title = decodeEntities((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ').trim());
  const description = decodeEntities(
    (
      html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ||
      html.match(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i)?.[1] ||
      html.match(/<meta[^>]+property=["']og:description["'][^>]*content=["']([^"']*)["']/i)?.[1] ||
      ''
    ).trim()
  );

  const text = decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|noscript|svg|template|iframe|canvas)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<(br|hr)\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|section|article|li|h[1-6]|tr|header|footer|main|aside|nav|ul|ol|table|dd|dt|blockquote)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .split('\n')
    .map((line) => line.replace(/[ \t\r\f\v]+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n');

  return { title, description, text };
}
