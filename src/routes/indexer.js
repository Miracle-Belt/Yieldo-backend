import express from 'express';
import config from '../config/index.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import * as indexerController from '../controllers/indexerController.js';

const router = express.Router();

/**
 * GET /v1/indexer/status
 * Returns whether indexer config is ready.
 */
router.get('/status', indexerController.getStatus);

/**
 * POST /v1/indexer/run
 * Admin-only: trigger a job on-demand.
 *
 * Body:
 *  - job: deposits | withdrawals | positions | snapshot | lagoonSync | monthlyReport
 *  - month: YYYY-MM (only for monthlyReport)
 */
const runGuards = config.nodeEnv === 'production' ? [authenticateToken, requireAdmin] : [];

router.post('/run', ...runGuards, indexerController.runJob);

export default router;

