const UNSUBSCRIBE_PATTERNS = [
  /unsubscribe/i,
  /opt.?out/i,
  /manage.?preferences/i,
  /email.?preferences/i,
  /stop.?receiving/i,
  /manage.?subscription/i,
];

export interface DetectionResult {
  isSubscription: boolean;
  unsubscribeUrl: string | null;
}

export function detectSubscription(
  listUnsubscribeHeader: string | null | undefined,
  snippet: string | null | undefined
): DetectionResult {
  if (listUnsubscribeHeader) {
    const urlMatch = listUnsubscribeHeader.match(/<([^>]+)>/g);
    if (urlMatch) {
      const urls = urlMatch.map((u) => u.replace(/[<>]/g, '').trim());
      const httpsUrl = urls.find((u) => u.startsWith('https://') || u.startsWith('http://'));
      return {
        isSubscription: true,
        unsubscribeUrl: httpsUrl ?? urls[0] ?? null,
      };
    }
    return { isSubscription: true, unsubscribeUrl: null };
  }

  if (snippet) {
    const isMatch = UNSUBSCRIBE_PATTERNS.some((pattern) => pattern.test(snippet));
    if (isMatch) {
      return { isSubscription: true, unsubscribeUrl: null };
    }
  }

  return { isSubscription: false, unsubscribeUrl: null };
}
