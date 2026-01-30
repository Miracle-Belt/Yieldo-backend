import * as indexerModel from '../models/indexerModel.js';
import * as indexerView from '../views/indexerView.js';

export async function getStatus(req, res) {
  const status = await indexerModel.getStatus();
  res.json(indexerView.status(status));
}

export async function runJob(req, res) {
  const { job, month } = req.body || {};

  if (!job) {
    return res.status(400).json({ error: 'Missing job' });
  }

  const result = await indexerModel.runJob({ job, month });
  if (result?.error && result.statusCode) {
    return res.status(result.statusCode).json(indexerView.runResult(result));
  }
  res.json(indexerView.runResult(result));
}

