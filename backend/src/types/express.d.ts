import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId: number;
    oauthState: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      currentUser?: {
        id: number;
        google_id: string;
        email: string;
        name: string | null;
        picture: string | null;
      };
    }
  }
}
