import config from '../config/index.js';

/**
 * Validate indexer-critical configuration (RPC + router)
 * Returns { valid: boolean, errors: string[] }
 */
export function validateIndexerConfig() {
  const errors = [];

  // Check RPC URL
  if (!config.chain.rpcUrl || config.chain.rpcUrl.includes('YOUR_API_KEY')) {
    errors.push('RPC_URL is not configured or contains placeholder. Set a valid RPC URL in .env');
  }

  // Check router address (needed for deposit indexing)
  if (!config.chain.routerAddress || config.chain.routerAddress === '0x0000000000000000000000000000000000000000') {
    errors.push('ROUTER_ADDRESS is not configured. Set deployed router address in .env');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate intent signing config (EIP-712 signer)
 * Returns { valid: boolean, errors: string[] }
 */
export function validateIntentSignerConfig() {
  const errors = [];

  if (
    !config.chain.intentSignerPrivateKey ||
    config.chain.intentSignerPrivateKey ===
      '0x0000000000000000000000000000000000000000000000000000000000000000'
  ) {
    errors.push('INTENT_SIGNER_PRIVATE_KEY is not configured. Set backend signer private key in .env');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Backwards-compatible alias (used to gate indexer jobs at startup)
 */
export function validateConfig() {
  return validateIndexerConfig();
}

/**
 * Check if indexer can run (has required config: RPC + router)
 */
export function canRunIndexer() {
  const validation = validateIndexerConfig();
  return validation.valid;
}
