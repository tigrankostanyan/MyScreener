import type { Express, Router } from 'express';
import routes from '../routes/index.js';

export function registerApi(app: Express): void {
  const regs: Array<[string, Router, string]> = [
    ['/api/auth', routes.auth, 'auth'],
    ['/api/realtime', routes.realtime, 'realtime'],
    ['/api/market', routes.market, 'market'],
    ['/api/walls', routes.wall, 'wall'],
    ['/api/alerts', routes.alert, 'alert'],
    ['/api/watchlists', routes.watchlist, 'watchlist'],
    ['/api/blacklist', routes.blacklist, 'blacklist'],
    ['/api/presets', routes.preset, 'preset'],
    ['/api/settings', routes.settings, 'settings'],
    ['/api/telegram', routes.telegram, 'telegram'],
    ['/api/billing', routes.billing, 'billing'],
    ['/api/admin', routes.admin, 'admin'],
    ['/api/user', routes.user, 'user'],
    ['/api/trading', routes.trading, 'trading'],
    ['/api/content', routes.content, 'content'],
    ['/api', routes.system, 'system'],
  ];

  for (const [mountPath, router, name] of regs) {
    if (typeof router !== 'function') {
      console.error(`[API] skipped ${name}: expected router function`);
      continue;
    }
    app.use(mountPath, router);
  }
}

export default registerApi;
