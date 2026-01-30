import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import * as kolController from '../controllers/kolController.js';

const router = express.Router();

/**
 * GET /v1/kol/me
 * Get current KOL profile
 */
router.get('/me', authenticateToken, kolController.getMe);

/**
 * PUT /v1/kol/me
 * Update KOL profile
 */
router.put('/me', authenticateToken, kolController.updateMe);

/**
 * PUT /v1/kol/me/socials
 * Update KOL social links
 */
router.put('/me/socials', authenticateToken, kolController.updateSocials);

/**
 * GET /v1/kol/page/:handle
 * Get public KOL page
 */
router.get('/page/:handle', kolController.getPublicPage);

/**
 * POST /v1/kol/page
 * Create/update KOL page
 */
router.post('/page', authenticateToken, kolController.upsertPage);

export default router;
