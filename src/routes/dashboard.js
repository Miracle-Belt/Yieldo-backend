import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import * as dashboardController from '../controllers/dashboardController.js';

const router = express.Router();

/**
 * GET /v1/kol/dashboard
 * KOL dashboard metrics
 */
router.get('/kol/dashboard', authenticateToken, dashboardController.kolDashboard);

/**
 * GET /v1/partner/lagoon/dashboard
 * Lagoon partner dashboard
 */
router.get('/partner/lagoon/dashboard', authenticateToken, dashboardController.lagoonDashboard);

/**
 * GET /v1/partner/lagoon/payouts.csv
 * Export payout CSV
 */
router.get('/partner/lagoon/payouts.csv', authenticateToken, dashboardController.lagoonPayoutsCsv);

export default router;
