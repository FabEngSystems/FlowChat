import { useState, useEffect, useRef } from 'react';
import { previewApi } from '../services/api';
import type { LinkPreviewData } from '../types';

const URL_REGEX = /(https?:\/\/[^\s<>"']+)/g;

export default function LinkPreview({ text }: { text: string }) {
  const [previews, setPreviews] = useState<LinkPreviewData[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!text) {
      setPreviews([]);
      return;
    }

    // Extract URLs from text
    const urls = text.match(URL_REGEX);
    if (!urls) {
      setPreviews([]);
      return;
    }

    // Deduplicate
    const uniqueUrls = [...new Set(urls)];

    // Filter out URLs already loaded or errored
    const newUrls = uniqueUrls.filter(
      (url) => !previews.some((p) => p.url === url) && !errors.has(url)
    );

    if (newUrls.length === 0) return;

    setLoading(true);

    // Fetch previews for new URLs (limit to 2)
    const urlsToFetch = newUrls.slice(0, 2);

    Promise.allSettled(
      urlsToFetch.map(async (url) => {
        try {
          const data = await previewApi.get(url);
          if (data.title || data.description || data.image) {
            setPreviews((prev) => [...prev, data]);
          } else {
            setErrors((prev) => new Set(prev).add(url));
          }
        } catch {
          setErrors((prev) => new Set(prev).add(url));
        }
      })
    ).finally(() => setLoading(false));

    return () => {
      // Cleanup on unmount
    };
  }, [text]);

  if (previews.length === 0 && !loading) return null;

  return (
    <>
      {loading && (
        <div className="link-preview-loading">
          <div className="spinner" />
        </div>
      )}
      {previews.slice(0, 2).map((preview, i) => (
        <a
          key={i}
          href={preview.url}
          target="_blank"
          rel="noopener noreferrer"
          className="link-preview-card"
          onClick={(e) => e.stopPropagation()}
        >
          {preview.image && (
            <div className="link-preview-image">
              <img src={preview.image} alt="" loading="lazy" />
            </div>
          )}
          <div className="link-preview-body">
            <div className="link-preview-site">
              {preview.favicon && (
                <img src={preview.favicon} alt="" className="link-preview-favicon" />
              )}
              <span>{preview.siteName}</span>
            </div>
            {preview.title && <div className="link-preview-title">{preview.title}</div>}
            {preview.description && (
              <div className="link-preview-desc">{preview.description}</div>
            )}
          </div>
        </a>
      ))}
    </>
  );
}
