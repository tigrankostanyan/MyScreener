import { SSEManager } from './realtime/sseManager.js';
import { MetricsService } from './observability/MetricsService.js';
import { ErrorTracker, MAX_RECENT_ERRORS } from './observability/ErrorTracker.js';
import { billingService } from './billing.js';

export const systemService = {
  getHealth() {
    return {
      status: 'ok',
      time: Date.now(),
      connections: SSEManager.getInstance().getActiveClientCount(),
    };
  },

  getMetrics(): string {
    return MetricsService.getInstance().render();
  },

  getErrors() {
    const tracker = ErrorTracker.getInstance();
    return {
      total: tracker.getRecent(MAX_RECENT_ERRORS).length,
      recent: tracker.getRecent(),
    };
  },

  getIntegrationsStatus() {
    return {
      billing: billingService.isConfigured(),
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      email: Boolean(process.env.SMTP_HOST),
      webhook: Boolean(process.env.WEBHOOK_SIGNING_SECRET),
    };
  },
};

export default systemService;
