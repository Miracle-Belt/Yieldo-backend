import * as campaignModel from '../models/campaignModel.js';
import * as campaignView from '../views/campaignView.js';

export async function list(req, res) {
  try {
    const { status } = req.query || {};
    const rows = await campaignModel.listCampaigns({ status });
    res.json(campaignView.list(rows));
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
}

export async function create(req, res) {
  try {
    const { name, payerType, payerName, startAt, endAt, vaultIds, kolIds, rules } = req.body || {};
    const result = await campaignModel.createCampaign({ name, payerType, payerName, startAt, endAt, vaultIds, kolIds, rules });
    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }
    res.json(campaignView.success({ campaignId: result.campaignId }));
  } catch (error) {
    console.error('Error creating campaign:', error);
    res.status(500).json({ error: 'Failed to create campaign' });
  }
}

export async function updateStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const result = await campaignModel.updateCampaignStatus({ id, status });
    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }
    res.json(campaignView.success());
  } catch (error) {
    console.error('Error updating campaign status:', error);
    res.status(500).json({ error: 'Failed to update campaign' });
  }
}

export async function payouts(req, res) {
  try {
    const { id } = req.params;
    const { month } = req.query || {};
    const result = await campaignModel.getCampaignPayouts({ id, month });
    if (result?.error) {
      return res.status(result.statusCode || 500).json({ error: result.error });
    }
    res.json(campaignView.payouts(result));
  } catch (error) {
    console.error('Error calculating payouts:', error);
    res.status(500).json({ error: 'Failed to calculate payouts' });
  }
}

