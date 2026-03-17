import { Request, Response } from 'express';
import { ReplySchema } from './conversations.dto';
import { listConversations, getConversationById, replyToConversation } from './conversations.service';

export async function listHandler(req: Request, res: Response) {
  const limit = Math.min(parseInt(String(req.query.limit || '50'), 10) || 50, 100);
  const list = await listConversations(limit);
  res.json({ ok: true, conversations: list });
}

export async function getByIdHandler(req: Request, res: Response) {
  const { id } = req.params;
  const conv = await getConversationById(id);
  if (!conv) {
    res.status(404).json({ ok: false, error: 'Conversation not found' });
    return;
  }
  res.json({ ok: true, conversation: conv });
}

export async function replyHandler(req: Request, res: Response) {
  const { id } = req.params;
  const body = ReplySchema.parse(req.body);
  const userId = (req as any).user?.id;
  if (!userId) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return;
  }
  const result = await replyToConversation(id, body.text, userId);
  if (!result) {
    res.status(404).json({ ok: false, error: 'Conversation not found' });
    return;
  }
  res.json(result);
}
