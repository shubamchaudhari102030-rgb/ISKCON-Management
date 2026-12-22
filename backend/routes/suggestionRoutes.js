import { Router } from 'express';
import {
  listMySuggestions,
  submitNewSuggestion,
} from '../controllers/suggestionController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { reportSubmissionLimiter } from '../middleware/rateLimitMiddleware.js';
import {
  validateBody,
  validateQuery,
} from '../middleware/validateMiddleware.js';
import {
  createSuggestionSchema,
  mySuggestionsQuerySchema,
} from '../utils/validators.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  reportSubmissionLimiter,
  validateBody(createSuggestionSchema),
  submitNewSuggestion
);

router.get(
  '/my',
  requireAuth,
  validateQuery(mySuggestionsQuerySchema),
  listMySuggestions
);

export default router;
