import { Router } from 'express';
import {
  getMyNotifications,
  readAllNotifications,
  readNotification,
} from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateObjectIdParam } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/', getMyNotifications);
router.patch('/read-all', readAllNotifications);
router.patch('/:id/read', validateObjectIdParam('id'), readNotification);

export default router;
