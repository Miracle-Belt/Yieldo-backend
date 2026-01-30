import express from 'express';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import * as depositController from '../controllers/depositController.js';

const router = express.Router();

/**
 * POST /v1/deposit-intents
 * Create a deposit intent and get EIP-712 signature
 */
router.post('/deposit-intents', optionalAuth, depositController.createIntent);

/**
 * POST /v1/deposit-intents/:intentHash/tx
 * Attach transaction hash to intent
 */
router.post('/deposit-intents/:intentHash/tx', depositController.attachTx);

/**
 * GET /v1/deposits
 * List deposits (with filters)
 */
router.get('/', authenticateToken, depositController.list);

export default router;
