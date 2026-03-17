import { Router } from 'express';
import { integrationAuth } from '../../middlewares/integrationAuth';
import { ordersHandler, marketingHandler, purchasesHandler } from './exports.controller';

export const exportsRouter = Router();

exportsRouter.use(integrationAuth);

exportsRouter.get('/orders', ordersHandler);
exportsRouter.get('/marketing', marketingHandler);
exportsRouter.get('/purchases', purchasesHandler);
