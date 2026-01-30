import * as depositModel from '../models/depositModel.js';
import * as depositView from '../views/depositView.js';

export async function createIntent(req, res) {
  try {
    const { vaultId, grossAssets, userAddress, kolId } = req.body || {};
    const result = await depositModel.createDepositIntent({
      vaultId,
      grossAssets,
      userAddress,
      kolId,
      authKolId: req.user?.kolId,
    });

    if (result?.error) {
      return res.status(result.statusCode || 500).json(depositView.intentCreated(result));
    }

    res.json(depositView.intentCreated(result));
  } catch (error) {
    console.error('Error creating deposit intent:', error);
    res.status(500).json({ error: 'Failed to create deposit intent' });
  }
}

export async function attachTx(req, res) {
  try {
    const { intentHash } = req.params;
    const { txHash } = req.body || {};
    const result = await depositModel.attachTxToIntent({ intentHash, txHash });

    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }

    res.json(depositView.success());
  } catch (error) {
    console.error('Error updating deposit intent:', error);
    res.status(500).json({ error: 'Failed to update intent' });
  }
}

export async function list(req, res) {
  try {
    const { kolId, vaultId, range } = req.query || {};
    const rows = await depositModel.listDeposits({
      kolId,
      vaultId,
      range,
      authKolId: req.user?.kolId,
    });
    res.json(depositView.list(rows));
  } catch (error) {
    console.error('Error fetching deposits:', error);
    res.status(500).json({ error: 'Failed to fetch deposits' });
  }
}

