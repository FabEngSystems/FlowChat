import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';

const URL_REGEX = /https?:\/\/[^\s<>"']+/gi;

export async function getLinkPreview(req: AuthRequest, res: Response) {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Validate URL format
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return res.status(400).json({ error: 'Invalid URL protocol' });
      }
    } catch {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    // Fetch the page
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'FlowChat/1.0 (Link Preview)',
        'Accept': 'text/html',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return res.status(400).json({ error: `Failed to fetch URL: ${response.status}` });
    }

    const html = await response.text();

    // Parse Open Graph and meta tags using regex (lightweight)
    const getMeta = (property: string): string | null => {
      const patterns = [
        new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["']`, 'i'),
        new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["']`, 'i'),
      ];
      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match) return match[1];
      }
      return null;
    };

    const getTitle = (): string => {
      const og = getMeta('og:title');
      if (og) return og;
      const twitter = getMeta('twitter:title');
      if (twitter) return twitter;
      const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
      if (titleMatch) return titleMatch[1].trim();
      return '';
    };

    const getDescription = (): string => {
      const og = getMeta('og:description');
      if (og) return og;
      const twitter = getMeta('twitter:description');
      if (twitter) return twitter;
      const desc = getMeta('description');
      if (desc) return desc;
      return '';
    };

    const getImage = (): string | null => {
      const og = getMeta('og:image');
      if (og) return og;
      const twitter = getMeta('twitter:image');
      if (twitter) return twitter;
      // Try to find first image
      const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (imgMatch) {
        const src = imgMatch[1];
        try {
          return new URL(src, url).href;
        } catch {
          return null;
        }
      }
      return null;
    };

    const getFavicon = (): string | null => {
      const iconMatch = html.match(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i);
      if (iconMatch) {
        try {
          return new URL(iconMatch[1], url).href;
        } catch {
          return null;
        }
      }
      return `${parsedUrl.origin}/favicon.ico`;
    };

    const getSiteName = (): string => {
      const og = getMeta('og:site_name');
      if (og) return og;
      return parsedUrl.hostname.replace('www.', '');
    };

    res.json({
      url: url,
      title: getTitle(),
      description: getDescription(),
      image: getImage(),
      favicon: getFavicon(),
      siteName: getSiteName(),
    });
  } catch (error: any) {
    if (error.name === 'TimeoutError' || error.code === 'ETIMEDOUT') {
      return res.status(408).json({ error: 'Request timed out' });
    }
    console.error('Link preview error:', error.message);
    res.status(500).json({ error: 'Failed to generate preview' });
  }
}
