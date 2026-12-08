import './env.js';

import { startApi } from './api.js';
import { ErrorTracker } from './services/observability/ErrorTracker.js';

const originalLog = console.log;

console.log = (...args: any[]) => {
  const msg = args.join(' ');
  if (msg.includes('Server started successfully') ||
    msg.includes('API: http://localhost') ||
    msg.includes('🕒')) {
    originalLog(...args);
  }
};

const PORT = Number(process.env.PORT) || 3002;

process.on('unhandledRejection', (reason) => {
  const err = reason instanceof Error ? reason : new Error(String(reason));
  ErrorTracker.getInstance().capture(err, { code: 'UNHANDLED_REJECTION' });
  console.error('[Process] Unhandled rejection:', reason);
});

process.on('uncaughtException', (err) => {
  ErrorTracker.getInstance().capture(err, { code: 'UNCAUGHT_EXCEPTION' });
  console.error('[Process] Uncaught exception:', err);
});

async function startApp() {
  const { app, stop } = await startApi();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n✅ Server started successfully on port ${PORT}`);
    console.log(`📡 API: http://localhost:${PORT}/api`);
    console.log(`🕒 ${new Date().toLocaleString()}\n`);
  });

  const shutdown = async () => {
    server.close();
    await stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startApp().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
