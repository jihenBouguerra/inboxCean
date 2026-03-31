import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { actionRateLimiter } from '../middleware/rateLimiter';
import {
  deleteBySenders,
  archiveBySenders,
  markReadBySenders,
  unsubscribeFromSender,
} from '../services/bulkActions';

const router = Router();
router.use(requireAuth, actionRateLimiter);

const sendersSchema = z.object({
  senderEmails: z.array(z.string().min(1)).min(1).max(500),
});

router.post('/delete', async (req: Request, res: Response) => {
  const parsed = sendersSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request body' });

  try {
    const result = await deleteBySenders(req.currentUser!.id, parsed.data.senderEmails);
    res.json(result);
  } catch (err) {
    console.error('Delete failed:', err);
    res.status(500).json({ error: 'Failed to delete messages' });
  }
});

router.post('/archive', async (req: Request, res: Response) => {
  const parsed = sendersSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request body' });

  try {
    const result = await archiveBySenders(req.currentUser!.id, parsed.data.senderEmails);
    res.json(result);
  } catch (err) {
    console.error('Archive failed:', err);
    res.status(500).json({ error: 'Failed to archive messages' });
  }
});

router.post('/read', async (req: Request, res: Response) => {
  const parsed = sendersSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request body' });

  try {
    const result = await markReadBySenders(req.currentUser!.id, parsed.data.senderEmails);
    res.json(result);
  } catch (err) {
    console.error('Mark read failed:', err);
    res.status(500).json({ error: 'Failed to mark messages as read' });
  }
});

router.post('/unsubscribe', async (req: Request, res: Response) => {
  const schema = z.object({ senderEmail: z.string().email() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request body' });

  try {
    const result = await unsubscribeFromSender(req.currentUser!.id, parsed.data.senderEmail);
    res.json(result);
  } catch (err) {
    console.error('Unsubscribe failed:', err);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

export default router;
