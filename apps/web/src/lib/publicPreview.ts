// TEMP_PUBLIC_SCREENER: set to false to re-enable login requirement for screener/scanner pages.
export const PUBLIC_SCREENER_PREVIEW = true;

export const PUBLIC_SCREENER_ROUTES = new Set([
  '/screener',
  '/focus',
  '/walls',
  '/spikes',
  '/liquidations',
  '/arbitrage',
  '/funding-oi',
  '/whales',
  '/history',
  '/pricing',
]);

export function isPublicScreenerRoute(pathname: string): boolean {
  return PUBLIC_SCREENER_PREVIEW && PUBLIC_SCREENER_ROUTES.has(pathname);
}
