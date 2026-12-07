export const scraperConfig = {
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  acceptLanguage: 'pl-PL,pl;q=0.9,en;q=0.8',
  directTimeoutMs: 12_000,
  jinaTimeoutMs: 20_000,
  imageTimeoutMs: 10_000,
  maxImages: 20,
  uploadPublicPath: '/uploads',
  /** Markers of anti-bot pages returned with HTTP 200. */
  blockMarkers: ['cf-browser-verification', 'DataDome'],
} as const;
