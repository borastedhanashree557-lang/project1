import { createApp } from './app.js';

const { app, db, config, logger } = createApp();

const server = app.listen(config.port, () => {
  logger.info('server_started', {
    port: config.port,
    nodeEnv: config.nodeEnv,
    dbPath: config.dbPath,
  });
});

function shutdown(signal) {
  logger.info('server_stopping', { signal });
  server.close(() => {
    db.close();
    logger.info('server_stopped');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
