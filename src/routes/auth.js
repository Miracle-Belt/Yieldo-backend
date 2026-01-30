import express from 'express';
import * as authController from '../controllers/authController.js';

const router = express.Router();

/**
 * POST /v1/auth/siwe/start
 * Generate SIWE message for client to sign
 */
router.post('/siwe/start', authController.siweStart);

/**
 * POST /v1/auth/siwe/verify
 * Verify SIWE signature and issue JWT
 */
router.post('/siwe/verify', authController.siweVerify);

export default router;
