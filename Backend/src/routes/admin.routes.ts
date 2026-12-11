// routes/admin.routes.ts
import { Router } from 'express';
import { adminLogin, getCurrentAdmin, getDashboardStats } from '../controllers/admin.controller';
import { requireAdmin } from '../middleware/adminAuth.middleware';

const router = Router();

router.post('/login', adminLogin);
router.get('/me', requireAdmin, getCurrentAdmin);
router.get('/stats', requireAdmin, getDashboardStats);

export default router;
