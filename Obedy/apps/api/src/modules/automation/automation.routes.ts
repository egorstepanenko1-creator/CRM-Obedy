import { Router } from 'express';
import { integrationAuth } from '../../middlewares/integrationAuth';
import { validate } from '../../middlewares/validate';
import {
  MenuTomorrowQuerySchema,
  UsersBySegmentQuerySchema,
  OrdersSummaryQuerySchema,
  AutomationSendPushSchema,
} from './automation.dto';
import {
  menuTomorrowHandler,
  usersBySegmentHandler,
  ordersSummaryHandler,
  sendPushHandler,
  segmentsRefreshHandler,
} from './automation.controller';

export const automationRouter = Router();

automationRouter.use(integrationAuth);

automationRouter.get('/menu-tomorrow', validate(MenuTomorrowQuerySchema, 'query'), menuTomorrowHandler);
automationRouter.get('/users-by-segment', validate(UsersBySegmentQuerySchema, 'query'), usersBySegmentHandler);
automationRouter.get('/orders-summary', validate(OrdersSummaryQuerySchema, 'query'), ordersSummaryHandler);
automationRouter.post('/send-push', validate(AutomationSendPushSchema), sendPushHandler);
automationRouter.post('/segments/refresh', segmentsRefreshHandler);
