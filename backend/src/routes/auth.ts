import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { getAuthorizationUrl, exchangeCode, getGoogleUserInfo, upsertUserAndTokens } from '../services/googleOAuth';
import { config } from '../config';
import { requireAuth } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/google', authRateLimiter, (req: Request, res: Response) => {
  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;
  const url = getAuthorizationUrl(state);
  res.redirect(url);
});

router.get('/callback', authRateLimiter, async (req: Request, res: Response) => {
  const { code, state, error } = req.query as Record<string, string>;

  if (error) {
    return res.redirect(`${config.FRONTEND_URL}/login?error=${encodeURIComponent(error)}`);
  }

  if (!state || state !== req.session.oauthState) {
    return res.redirect(`${config.FRONTEND_URL}/login?error=invalid_state`);
  }

  delete req.session.oauthState;

  try {
    const tokens = await exchangeCode(code);
    const userInfo = await getGoogleUserInfo(tokens.access_token);
    const userId = upsertUserAndTokens(
      userInfo.googleId,
      userInfo.email,
      userInfo.name,
      userInfo.picture,
      tokens
    );
    req.session.userId = userId;
    res.redirect(`${config.FRONTEND_URL}/dashboard`);
  } catch (err) {
    res.redirect(`${config.FRONTEND_URL}/login?error=auth_failed`);
  }
});

router.post('/logout', requireAuth, (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

router.get('/me', requireAuth, (req: Request, res: Response) => {
  res.json(req.currentUser);
});

export default router;
