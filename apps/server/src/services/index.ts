import watchlistService from './watchlist.js';
import blacklistService from './blacklist.js';
import presetService from './preset.js';
import settingsService from './settings.js';
import alertService from './alert.js';
import wallService from './wall.js';
import marketService from './market.js';
import billingService from './billing.js';
import adminService from './admin.js';
import auditService from './audit.js';
import userService from './user.js';
import systemService from './system.js';

export {
  watchlistService,
  blacklistService,
  presetService,
  settingsService,
  alertService,
  wallService,
  marketService,
  billingService,
  adminService,
  auditService,
  userService,
  systemService,
};

export default {
  watchlist: watchlistService,
  blacklist: blacklistService,
  preset: presetService,
  settings: settingsService,
  alert: alertService,
  wall: wallService,
  market: marketService,
  billing: billingService,
  admin: adminService,
  audit: auditService,
  user: userService,
  system: systemService,
};
