import { Router } from 'express';
import authRoutes from './auth';
import emailRoutes from './emails';
import actionRoutes from './actions';

const router = Router();

router.use('/auth', authRoutes);
router.use('/emails', emailRoutes);
router.use('/actions', actionRoutes);

export default router;
