function setupProcessLifecycle() {
  process.on('uncaughtException', (arg) => {
    console.error('❌ Uncaught error:', arg?.stack || arg);
  });
  process.on('unhandledRejection', (arg) => {
    console.error('❌ Unhandled promise rejection:', arg);
  });
  process.on('uncaughtExceptionMonitor', (arg, arg2) => {
    console.error('[UNCAUGHT MONITOR]', arg2, arg?.stack || arg);
  });
  process.on('exit', (arg) => {
    console.error(`[PROCESS EXIT] code=${arg} pid=${process.pid} memory=${JSON.stringify(process.memoryUsage())}`);
  });
  process.on('SIGINT', () => {
    console.error('[PROCESS] SIGINT received — graceful shutdown');
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    console.error('[PROCESS] SIGTERM received — graceful shutdown');
    process.exit(0);
  });
}
setupProcessLifecycle();
module.exports = { setupProcessLifecycle };
