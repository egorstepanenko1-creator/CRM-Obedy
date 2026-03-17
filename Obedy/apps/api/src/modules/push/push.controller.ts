import { Request, Response } from 'express';
import { registerDevice } from './push.service';
import { RegisterDeviceSchema } from './push.dto';

export async function registerDeviceHandler(req: Request, res: Response): Promise<void> {
  const body = RegisterDeviceSchema.parse(req.body);
  const userId = req.user?.id;
  await registerDevice(body, userId);
  res.status(204).send();
}
