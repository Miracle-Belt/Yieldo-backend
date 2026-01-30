import * as vaultModel from '../models/vaultModel.js';
import * as vaultView from '../views/vaultView.js';

export async function listVaults(req, res) {
  try {
    const { partner, chainId } = req.query || {};
    const rows = await vaultModel.listVaults({ partner, chainId });
    res.json(vaultView.list(rows));
  } catch (error) {
    console.error('Error fetching vaults:', error);
    res.status(500).json({ error: 'Failed to fetch vaults' });
  }
}

export async function getVault(req, res) {
  try {
    const { id } = req.params;
    const vault = await vaultModel.getVaultById(id);
    if (!vault) {
      return res.status(404).json({ error: 'Vault not found' });
    }
    res.json(vaultView.detail(vault));
  } catch (error) {
    console.error('Error fetching vault:', error);
    res.status(500).json({ error: 'Failed to fetch vault' });
  }
}

