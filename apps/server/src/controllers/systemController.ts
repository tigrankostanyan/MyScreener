import { Request, Response, NextFunction } from 'express';
import { SSEManager } from '../services/realtime/sseManager.js';
import { BillingProvider } from '../services/billing/BillingProvider.js';
import { MetricsService } from '../services/observability/MetricsService.js';
import { ErrorTracker, MAX_RECENT_ERRORS } from '../services/observability/ErrorTracker.js';
import { WallEngine } from '../services/wall-engine/WallEngine.js';
import { runAllDomainTests } from '../../tests/domainTests.js';
import { runSecurityHardeningTests } from '../../tests/securityHardeningTests.js';
import { runBillingAndNotificationTests } from '../../tests/billingAndNotificationTests.js';
import { runTelegramLinkingTests } from '../../tests/telegramLinkingTests.js';

export class SystemController {
  private runTestsInFlight: Promise<{
    total: number;
    passed: number;
    failed: number;
    results: any[];
  }> | null = null;

  constructor(
    private readonly sseManager: SSEManager,
    private readonly billingProvider: BillingProvider,
    private readonly metricsService: MetricsService,
    private readonly errorTracker: ErrorTracker
  ) {}

  health = (_req: Request, res: Response): void => {
    res.json({
      status: 'ok',
      time: Date.now(),
      connections: this.sseManager.getActiveClientCount()
    });
  };

  metrics = (_req: Request, res: Response): void => {
    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(this.metricsService.render());
  };

  errors = (_req: Request, res: Response): void => {
    res.json({
      total: this.errorTracker.getRecent(MAX_RECENT_ERRORS).length,
      recent: this.errorTracker.getRecent()
    });
  };

  integrationsStatus = (_req: Request, res: Response): void => {
    res.json({
      billing: this.billingProvider.isConfigured,
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      email: Boolean(process.env.SMTP_HOST),
      webhook: Boolean(process.env.WEBHOOK_SIGNING_SECRET)
    });
  };

  runTests = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.runTestsInFlight) {
        const wallEngine = WallEngine.getInstance();
        const prevWallConfig = wallEngine.getConfig();
        this.runTestsInFlight = (async () => {
          try {
            const domainResults = await runAllDomainTests();
            const securityResults = await runSecurityHardeningTests();
            const billingResults = await runBillingAndNotificationTests();
            const telegramResults = await runTelegramLinkingTests();
            const allResults = [...domainResults, ...securityResults, ...billingResults, ...telegramResults];
            return {
              total: allResults.length,
              passed: allResults.filter((r) => r.passed).length,
              failed: allResults.filter((r) => !r.passed).length,
              results: allResults
            };
          } finally {
            wallEngine.setConfig(prevWallConfig);
            this.runTestsInFlight = null;
          }
        })();
      }
      const payload = await this.runTestsInFlight;
      res.json(payload);
    } catch (e: any) {
      next(e);
    }
  };
}
