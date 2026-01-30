import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import * as campaignController from '../controllers/campaignController.js';

const router = express.Router();

/**
 * GET /v1/admin/campaigns
 * List all campaigns (admin only)
 */
router.get('/admin/campaigns', authenticateToken, campaignController.list);

/**
 * POST /v1/admin/campaigns
 * Create a new campaign (admin only)
 */
router.post('/admin/campaigns', authenticateToken, campaignController.create);

/**
 * PUT /v1/admin/campaigns/:id/status
 * Update campaign status (DRAFT -> ACTIVE -> ENDED)
 */
router.put('/admin/campaigns/:id/status', authenticateToken, campaignController.updateStatus);

/**
 * GET /v1/admin/campaigns/:id/payouts
 * Get payout calculation for a campaign
 */
router.get('/admin/campaigns/:id/payouts', authenticateToken, campaignController.payouts);

export default router;
