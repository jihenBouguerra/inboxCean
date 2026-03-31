import { Request, Response, NextFunction } from 'express';
import { getDb } from '../db/client';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const db = getDb();
  const user = db.prepare(
    'SELECT id, google_id, email, name, picture FROM users WHERE id = ?'
  ).get(userId) as { id: number; google_id: string; email: string; name: string | null; picture: string | null } | undefined;

  if (!user) {
    req.session.destroy(() => {});
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  req.currentUser = user;
  next();
}
