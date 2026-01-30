import config from '../config/index.js';
import { validateConfig, validateIntentSignerConfig } from '../utils/configValidator.js';
import { indexDeposits, indexWithdrawals, updatePositions } from '../services/indexer.js';
import { runDailySnapshot } from '../services/snapshot.js';
import { syncLagoonVaults } from '../services/lagoonSync.js';
import { generateMonthlyReport } from '../services/monthlyReport.js';

export function getStatus() {
  const indexerValidation = validateConfig();
  const intentSignerValidation = validateIntentSignerConfig();

  return {
    indexerReady: indexerValidation.valid,
    errors: indexerValidation.errors,
    intentSignerReady: intentSignerValidation.valid,
    intentSignerErrors: intentSignerValidation.errors,
    timestamp: new Date().toISOString(),
  };
}

export async function runJob({ job, month }) {
  const indexerValidation = validateConfig();
  const rpcRequired = ['deposits', 'withdrawals', 'positions', 'snapshot'].includes(job);
  if (rpcRequired && !indexerValidation.valid) {
    return {
      error: 'Indexer configuration incomplete',
      details: indexerValidation.errors,
      statusCode: 400,
    };
  }

  switch (job) {
    case 'deposits':
      await indexDeposits();
      break;
    case 'withdrawals':
      await indexWithdrawals();
      break;
    case 'positions':
      await updatePositions();
      break;
    case 'snapshot':
      await runDailySnapshot();
      break;
    case 'lagoonSync':
      await syncLagoonVaults();
      break;
    case 'monthlyReport': {
      const monthStr =
        month ||
        (() => {
          const lastMonth = new Date();
          lastMonth.setMonth(lastMonth.getMonth() - 1);
          return `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
        })();
      await generateMonthlyReport(monthStr);
      break;
    }
    default:
      return { error: `Unknown job: ${job}`, statusCode: 400 };
  }

  return { ok: true, job, timestamp: new Date().toISOString() };
}

export function getRunGuards() {
  // Routes can use this to decide whether to enforce admin auth.
  // In dev, allow for easier local testing.
  return config.nodeEnv === 'production';
}

