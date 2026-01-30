import { ethers } from 'ethers';
import config from '../config/index.js';

const DOMAIN_NAME = 'YieldoDepositRouter';
const DOMAIN_VERSION = '1';

const DEPOSIT_INTENT_TYPE = {
  DepositIntent: [
    { name: 'user', type: 'address' },
    { name: 'vault', type: 'address' },
    { name: 'kol', type: 'address' },
    { name: 'grossAssets', type: 'uint256' },
    { name: 'deadline', type: 'uint256' },
    { name: 'nonce', type: 'uint256' },
  ],
};

/**
 * Create EIP-712 domain separator
 */
export function getDomain(chainId, verifyingContract) {
  return {
    name: DOMAIN_NAME,
    version: DOMAIN_VERSION,
    chainId,
    verifyingContract,
  };
}

/**
 * Sign a deposit intent using EIP-712
 */
export async function signDepositIntent(intent, chainId, routerAddress) {
  if (!config.chain.intentSignerPrivateKey) {
    throw new Error('INTENT_SIGNER_PRIVATE_KEY not configured');
  }

  const signer = new ethers.Wallet(config.chain.intentSignerPrivateKey);
  const domain = getDomain(chainId, routerAddress);

  const signature = await signer.signTypedData(domain, DEPOSIT_INTENT_TYPE, intent);

  return signature;
}

/**
 * Verify a deposit intent signature
 */
export function verifyDepositIntentSignature(intent, signature, chainId, routerAddress, expectedSigner) {
  const domain = getDomain(chainId, routerAddress);
  
  try {
    const recoveredAddress = ethers.verifyTypedData(
      domain,
      DEPOSIT_INTENT_TYPE,
      intent,
      signature
    );
    
    return recoveredAddress.toLowerCase() === expectedSigner.toLowerCase();
  } catch (error) {
    return false;
  }
}

/**
 * Generate intent hash (for database storage)
 */
export function hashIntent(intent, chainId, routerAddress) {
  const domain = getDomain(chainId, routerAddress);
  const hash = ethers.TypedDataEncoder.hash(domain, DEPOSIT_INTENT_TYPE, intent);
  return hash;
}
