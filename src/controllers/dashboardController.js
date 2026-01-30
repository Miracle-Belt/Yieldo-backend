import * as dashboardModel from '../models/dashboardModel.js';
import * as dashboardView from '../views/dashboardView.js';

export async function kolDashboard(req, res) {
  try {
    const { kolId } = req.user;
    const data = await dashboardModel.getKolDashboard(kolId);
    res.json(dashboardView.kolDashboard(data));
  } catch (error) {
    console.error('Error fetching KOL dashboard:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
}

export async function lagoonDashboard(req, res) {
  try {
    const data = await dashboardModel.getLagoonDashboard();
    res.json(dashboardView.lagoonDashboard(data));
  } catch (error) {
    console.error('Error fetching partner dashboard:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard' });
  }
}

export async function lagoonPayoutsCsv(req, res) {
  try {
    const { month, campaignId } = req.query || {};
    const rows = await dashboardModel.getLagoonPayoutCsvRows({ month, campaignId });
    const csv = dashboardView.lagoonPayoutCsv({ rows, month });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${csv.filename}"`);
    res.send(csv.body);
  } catch (error) {
    console.error('Error generating payout CSV:', error);
    res.status(500).json({ error: 'Failed to generate payout CSV' });
  }
}

