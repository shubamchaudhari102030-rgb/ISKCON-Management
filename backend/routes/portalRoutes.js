import { Router } from 'express';
import {
  getPublicAnnouncements,
  getPublicSettings,
} from '../controllers/portalController.js';

const router = Router();

router.get('/settings', getPublicSettings);
router.get('/announcements', getPublicAnnouncements);

export default router;
