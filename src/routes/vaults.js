import express from 'express';
import * as vaultController from '../controllers/vaultController.js';

const router = express.Router();

/**
 * GET /v1/vaults
 * List all visible vaults
 */
router.get('/', vaultController.listVaults);

/**
 * GET /v1/vaults/:id
 * Get vault details
 */
router.get('/:id', vaultController.getVault);

export default router;
