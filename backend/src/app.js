import express from 'express';
import { createDatabase } from './config/database.js';
import { loadConfig } from './config/env.js';
import { createLogger } from './config/logger.js';
import { createAuditController } from './controllers/audit.controller.js';
import { createAuthController } from './controllers/auth.controller.js';
import { createClinicController } from './controllers/clinic.controller.js';
import { createDepartmentsController } from './controllers/departments.controller.js';
import { createDoctorsController } from './controllers/doctors.controller.js';
import { createSubscriptionsController } from './controllers/subscriptions.controller.js';
import { createAuthMiddleware } from './middlewares/auth.js';
import { createCorsMiddleware } from './middlewares/cors.js';
import { createErrorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createRateLimiter } from './middlewares/rateLimiter.js';
import { createRequestLogger } from './middlewares/requestLogger.js';
import { securityHeaders } from './middlewares/securityHeaders.js';
import { createAuditRepository } from './repositories/audit.repository.js';
import { createAuthRepository } from './repositories/auth.repository.js';
import { createClinicRepository } from './repositories/clinic.repository.js';
import { createDepartmentsRepository } from './repositories/departments.repository.js';
import { createDoctorsRepository } from './repositories/doctors.repository.js';
import { createSubscriptionsRepository } from './repositories/subscriptions.repository.js';
import { createAuditRoutes } from './routes/audit.routes.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import { createClinicRoutes } from './routes/clinic.routes.js';
import { createDepartmentsRoutes } from './routes/departments.routes.js';
import { createDoctorsRoutes } from './routes/doctors.routes.js';
import { createSubscriptionsRoutes } from './routes/subscriptions.routes.js';
import { createAuditService } from './services/audit.service.js';
import { createAuthService } from './services/auth.service.js';
import { createClinicService } from './services/clinic.service.js';
import { createDepartmentsService } from './services/departments.service.js';
import { createDoctorsService } from './services/doctors.service.js';
import { createSubscriptionsService } from './services/subscriptions.service.js';

/**
 * Builds and wires the Express application, database, repositories, services, and routes.
 */
export function createApp(configOverrides = {}, { silentLogger = false } = {}) {
  const config = loadConfig(configOverrides);
  const logger = createLogger({ silent: silentLogger });
  const db = createDatabase(config);

  const authRepository = createAuthRepository(db);
  const auditRepository = createAuditRepository(db);
  const clinicRepository = createClinicRepository(db);
  const departmentsRepository = createDepartmentsRepository(db);
  const doctorsRepository = createDoctorsRepository(db);
  const subscriptionsRepository = createSubscriptionsRepository(db);

  const authService = createAuthService({ config, authRepository, auditRepository });
  const clinicService = createClinicService({
    db,
    config,
    clinicRepository,
    departmentsRepository,
    doctorsRepository,
    subscriptionsRepository,
  });
  const doctorsService = createDoctorsService({
    db,
    doctorsRepository,
    departmentsRepository,
    subscriptionsRepository,
    auditRepository,
  });
  const departmentsService = createDepartmentsService({
    db,
    departmentsRepository,
    auditRepository,
  });
  const subscriptionsService = createSubscriptionsService({
    db,
    subscriptionsRepository,
    departmentsRepository,
    auditRepository,
  });
  const auditService = createAuditService({ db, auditRepository });

  const authController = createAuthController(authService);
  const clinicController = createClinicController(clinicService);
  const doctorsController = createDoctorsController(doctorsService);
  const departmentsController = createDepartmentsController(departmentsService);
  const subscriptionsController = createSubscriptionsController(subscriptionsService);
  const auditController = createAuditController(auditService);

  const authenticate = createAuthMiddleware(config, authRepository);
  const globalRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 300 });
  const authRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 30 });

  const app = express();
  app.disable('x-powered-by');
  if (config.isProd) {
    app.set('trust proxy', 1);
  }
  app.use(securityHeaders);
  app.use(createCorsMiddleware(config.corsOrigins));
  app.use(createRequestLogger(logger));
  app.use('/api/v1', globalRateLimiter);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/v1/health', clinicController.health);
  app.use(
    '/api/v1/auth',
    createAuthRoutes({ authController, authenticate, authRateLimiter })
  );
  app.use('/api/v1/clinic', createClinicRoutes({ clinicController, authenticate }));
  app.use('/api/v1/doctors', createDoctorsRoutes({ doctorsController, authenticate }));
  app.use('/api/v1/departments', createDepartmentsRoutes({ departmentsController, authenticate }));
  app.use(
    '/api/v1/subscriptions',
    createSubscriptionsRoutes({ subscriptionsController, authenticate })
  );
  app.use('/api/v1/audit-events', createAuditRoutes({ auditController, authenticate }));

  app.use(notFoundHandler);
  app.use(createErrorHandler(config, logger));

  return { app, db, config, logger };
}
