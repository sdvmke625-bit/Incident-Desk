import express from 'express';
import { asyncHandler } from './utils/asyncHandler.js';
import { authenticate, allowRoles } from './middleware/auth.js';
import { validate } from './middleware/validate.js';
import { controllers as c } from './controllers.js';
import { registerSchema, loginSchema } from './modules/auth/auth.schemas.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
  transitionSchema,
  rootCauseSchema,
  timelineNoteSchema,
  createActionSchema,
  updateActionSchema,
  listQuerySchema,
} from './modules/incidents/incident.schemas.js';
export const apiRouter = express.Router();
const action = (fn) => asyncHandler(fn);
apiRouter.get('/health', c.health);
apiRouter.post('/auth/register', validate(registerSchema), action(c.register));
apiRouter.post('/auth/login', validate(loginSchema), action(c.login));
apiRouter.get('/auth/me', authenticate, action(c.me));
apiRouter.get('/users', authenticate, allowRoles('admin'), action(c.users));
apiRouter.get('/incidents', authenticate, validate(listQuerySchema), action(c.incidents));
apiRouter.post(
  '/incidents',
  authenticate,
  validate(createIncidentSchema),
  action(c.createIncident),
);
apiRouter.get('/incidents/:id', authenticate, action(c.incident));
apiRouter.patch(
  '/incidents/:id',
  authenticate,
  validate(updateIncidentSchema),
  action(c.updateIncident),
);
apiRouter.post(
  '/incidents/:id/transitions',
  authenticate,
  validate(transitionSchema),
  action(c.transition),
);
apiRouter.patch(
  '/incidents/:id/root-cause',
  authenticate,
  validate(rootCauseSchema),
  action(c.rootCause),
);
apiRouter.get('/incidents/:id/timeline', authenticate, action(c.timeline));
apiRouter.post(
  '/incidents/:id/timeline',
  authenticate,
  validate(timelineNoteSchema),
  action(c.addTimeline),
);
apiRouter.get('/incidents/:id/action-items', authenticate, action(c.actionItems));
apiRouter.post(
  '/incidents/:id/action-items',
  authenticate,
  validate(createActionSchema),
  action(c.createActionItem),
);
apiRouter.patch(
  '/action-items/:actionItemId',
  authenticate,
  validate(updateActionSchema),
  action(c.updateActionItem),
);
apiRouter.get('/incidents/:id/postmortem', authenticate, action(c.postmortem));
apiRouter.get('/analytics/summary', authenticate, allowRoles('admin'), action(c.analytics));
apiRouter.get('/analytics/trends', authenticate, allowRoles('admin'), action(c.trends));
apiRouter.get('/incidents/:id/audit', authenticate, allowRoles('admin'), action(c.audit));
