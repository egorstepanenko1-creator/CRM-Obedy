import { Router } from 'express';
import {
  integrationRateLimiter,
  vkMessageRateLimiter,
  vkCommentRateLimiter,
  eventsRateLimiter,
  campaignsRateLimiter,
} from '../../middlewares/rateLimit';
import { integrationAuth } from '../../middlewares/integrationAuth';
import {
  vkIncomingHandler,
  vkMessageHandler,
  vkCommentHandler,
  vkMenuHandler,
  vkSessionGetHandler,
  vkSessionUpdateHandler,
  vkSessionResetHandler,
  eventsAckHandler,
  eventsPullHandler,
  campaignsSleepingEmitHandler,
} from './integrations.controller';

export const integrationsRouter = Router();

integrationsRouter.use(integrationAuth);

// Path-specific rate limits (separate buckets; avoids self-DDoS under VK + campaigns + operator replies)
integrationsRouter.post('/vk/message', vkMessageRateLimiter, vkMessageHandler);
integrationsRouter.post('/vk/comment', vkCommentRateLimiter, vkCommentHandler);
integrationsRouter.get('/events/pull', eventsRateLimiter, eventsPullHandler);
integrationsRouter.post('/events/ack', eventsRateLimiter, eventsAckHandler);
integrationsRouter.post('/campaigns/sleeping/emit', campaignsRateLimiter, campaignsSleepingEmitHandler);

// Remaining integration routes — shared default limit
integrationsRouter.use(integrationRateLimiter);
integrationsRouter.get('/vk/session', vkSessionGetHandler);
integrationsRouter.patch('/vk/session', vkSessionUpdateHandler);
integrationsRouter.post('/vk/session/reset', vkSessionResetHandler);
integrationsRouter.get('/vk/menu', vkMenuHandler);
integrationsRouter.post('/vk/incoming', vkIncomingHandler);

