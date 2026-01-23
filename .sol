[
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"name": "allowance",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "approve",
		"outputs": [
			{
				"internalType": "bool",
				"name": "",
				"type": "bool"
			}
		],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"name": "balanceOf",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "transfer",
		"outputs": [
			{
				"internalType": "bool",
				"name": "",
				"type": "bool"
			}
		],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "transferFrom",
		"outputs": [
			{
				"internalType": "bool",
				"name": "",
				"type": "bool"
			}
		],
		"stateMutability": "nonpayable",
		"type": "function"
	}
]


// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * YieldoDepositRouter (MVP)
 *
 * - Takes 10 bps fee from deposit amount (grossAssets)
 * - Routes netAssets into Lagoon vault
 * - Supports syncDeposit() when vault.isTotalAssetsValid() == true
 * - Supports requestDeposit() otherwise
 * - Hard-attribution: kol + vault + amount are bound by EIP-712 signed intent from Yieldo backend signer
 * - Pull-based fee claiming (avoids griefing if KOL address reverts on transfer)
 *
 * Lagoon references:
 *  - syncDeposit(assets, receiver, referral), isTotalAssetsValid()  (sync)
 *  - requestDeposit(assets, controller, owner) (async)
 */

interface IERC20 {
  function balanceOf(address) external view returns (uint256);
  function transfer(address, uint256) external returns (bool);
  function transferFrom(address, address, uint256) external returns (bool);
  function approve(address, uint256) external returns (bool);
  function allowance(address, address) external view returns (uint256);
}

interface ILagoonVaultLike {
  function asset() external view returns (address); // ERC-4626 style
  function isTotalAssetsValid() external view returns (bool);

  // Sync path
  function syncDeposit(uint256 assets, address receiver, address referral)
    external
    payable
    returns (uint256 shares);

  // Async path (ERC-7540 style)
  function requestDeposit(uint256 assets, address controller, address owner)
    external
    payable
    returns (uint256 requestId);
}

library SafeERC20 {
  function safeTransferFrom(IERC20 token, address from, address to, uint256 amount) internal {
    require(token.transferFrom(from, to, amount), "TRANSFER_FROM_FAILED");
  }
  function safeTransfer(IERC20 token, address to, uint256 amount) internal {
    require(token.transfer(to, amount), "TRANSFER_FAILED");
  }
  function safeApprove(IERC20 token, address spender, uint256 amount) internal {
    require(token.approve(spender, amount), "APPROVE_FAILED");
  }
}

contract YieldoDepositRouter {
  using SafeERC20 for IERC20;

  // ----------------------------
  // Config (admin)
  // ----------------------------
  address public owner;
  address public treasury;        // Yieldo treasury for protocol share
  address public intentSigner;    // backend signer that authorizes (kol, vault, amount,...)

  // Fees
  uint16 public depositFeeBps = 10;      // 10 bps = 0.10%
  uint16 public kolShareBps = 7000;      // 70% of the depositFee
  // protocolShare = 10000 - kolShareBps

  // ----------------------------
  // Accounting (pull pattern)
  // feeBalances[beneficiary][token] = amount
  // ----------------------------
  mapping(address => mapping(address => uint256)) public feeBalances;

  // Replay protection
  mapping(bytes32 => bool) public usedIntents;

  // EIP-712 domain data (pseudocode)
  bytes32 public DOMAIN_SEPARATOR;
  bytes32 public constant INTENT_TYPEHASH = keccak256(
    "DepositIntent(address user,address vault,address kol,uint256 grossAssets,uint256 deadline,uint256 nonce)"
  );

  // ----------------------------
  // Events
  // ----------------------------
  event DepositRouted(
    bytes32 indexed depositId,
    bytes32 indexed intentHash,
    address indexed user,
    address vault,
    address asset,
    address kol,
    uint256 grossAssets,
    uint256 netAssets,
    uint256 feeAssets,
    bool isSync,
    uint256 lagoonOut // shares (sync) OR requestId (async)
  );

  event FeeAccrued(address indexed beneficiary, address indexed token, uint256 amount);
  event FeeClaimed(address indexed beneficiary, address indexed token, address to, uint256 amount);

  event ConfigUpdated(bytes32 indexed what, address value);
  event FeeParamsUpdated(uint16 depositFeeBps, uint16 kolShareBps);

  // ----------------------------
  // Structs
  // ----------------------------
  struct DepositIntent {
    address user;         // must be msg.sender
    address vault;        // Lagoon vault
    address kol;          // KOL payout address (or KOL wallet)
    uint256 grossAssets;  // user inputs gross amount
    uint256 deadline;     // intent expiry
    uint256 nonce;        // unique per intent
  }

  // ----------------------------
  // Modifiers
  // ----------------------------
  modifier onlyOwner() {
    require(msg.sender == owner, "NOT_OWNER");
    _;
  }

  constructor(address _treasury, address _intentSigner) {
    owner = msg.sender;
    treasury = _treasury;
    intentSigner = _intentSigner;
  }

  // ----------------------------
  // Admin config
  // ----------------------------
  function setTreasury(address _treasury) external onlyOwner {
    treasury = _treasury;
    emit ConfigUpdated("treasury", _treasury);
  }

  function setIntentSigner(address _signer) external onlyOwner {
    intentSigner = _signer;
    emit ConfigUpdated("intentSigner", _signer);
  }

  function setFeeParams(uint16 _depositFeeBps, uint16 _kolShareBps) external onlyOwner {
    require(_depositFeeBps <= 100, "FEE_TOO_HIGH"); // guardrail: <= 1%
    require(_kolShareBps <= 10000, "BAD_SHARE");
    depositFeeBps = _depositFeeBps;
    kolShareBps = _kolShareBps;
    emit FeeParamsUpdated(_depositFeeBps, _kolShareBps);
  }

  // ----------------------------
  // Core: deposit routing
  // ----------------------------
  function depositWithIntent(DepositIntent calldata intent, bytes calldata sig)
    external
    returns (bytes32 depositId, uint256 lagoonOut)
  {
    // Split the checks into separate functions to reduce stack depth
    validateIntent(intent, sig);

    // Pull tokens
    address asset = pullTokens(intent);

    // Calculate the fees
    (uint256 fee, uint256 net) = calculateFees(intent.grossAssets);

    // Split the fee
    splitFees(intent, fee, asset);

    // Approve vault
    approveVault(intent.vault, net);

    // Perform sync or async deposit
    lagoonOut = performDeposit(intent, net);

    depositId = keccak256(abi.encodePacked(_hashIntent(intent), block.chainid, address(this)));

    emit DepositRouted(
      depositId,
      _hashIntent(intent),
      msg.sender,
      intent.vault,
      asset,
      intent.kol,
      intent.grossAssets,
      net,
      fee,
      lagoonOut != 0,
      lagoonOut
    );
  }

  function validateIntent(DepositIntent calldata intent, bytes calldata sig) internal {
    require(block.timestamp <= intent.deadline, "INTENT_EXPIRED");
    require(intent.user == msg.sender, "USER_MISMATCH");

    bytes32 intentHash = _hashIntent(intent);
    require(!usedIntents[intentHash], "INTENT_ALREADY_USED");
    usedIntents[intentHash] = true;

    require(_verifyIntentSig(intentHash, sig), "BAD_INTENT_SIG");
  }

  function pullTokens(DepositIntent calldata intent) internal returns (address asset) {
    asset = ILagoonVaultLike(intent.vault).asset();
    IERC20 token = IERC20(asset);
    uint256 gross = intent.grossAssets;
    require(gross > 0, "ZERO_AMOUNT");
    token.safeTransferFrom(msg.sender, address(this), gross);
  }

  function calculateFees(uint256 grossAssets) internal view returns (uint256 fee, uint256 net) {
    fee = (grossAssets * depositFeeBps) / 10000;
    net = grossAssets - fee;
  }

  function splitFees(DepositIntent calldata intent, uint256 fee, address asset) internal {
    uint256 kolCut = (fee * kolShareBps) / 10000;
    uint256 protocolCut = fee - kolCut;

    if (kolCut > 0) {
      feeBalances[intent.kol][asset] += kolCut;
      emit FeeAccrued(intent.kol, asset, kolCut);
    }
    if (protocolCut > 0) {
      feeBalances[treasury][asset] += protocolCut;
      emit FeeAccrued(treasury, asset, protocolCut);
    }
  }

  function approveVault(address vault, uint256 netAssets) internal {
    IERC20 token = IERC20(ILagoonVaultLike(vault).asset());
    token.safeApprove(vault, 0);
    token.safeApprove(vault, netAssets);
  }

  function performDeposit(DepositIntent calldata intent, uint256 netAssets) internal returns (uint256 lagoonOut) {
    bool isSync = ILagoonVaultLike(intent.vault).isTotalAssetsValid();

    if (isSync) {
      lagoonOut = ILagoonVaultLike(intent.vault).syncDeposit(netAssets, msg.sender, address(0));
    } else {
      lagoonOut = ILagoonVaultLike(intent.vault).requestDeposit(netAssets, msg.sender, address(this));
    }
  }

  // ----------------------------
  // Fee claiming (pull pattern)
  // ----------------------------
  function claimFees(address token, address to, uint256 amount) external {
    require(to != address(0), "BAD_TO");
    uint256 bal = feeBalances[msg.sender][token];
    require(amount <= bal, "INSUFFICIENT");
    feeBalances[msg.sender][token] = bal - amount;

    IERC20(token).safeTransfer(to, amount);
    emit FeeClaimed(msg.sender, token, to, amount);
  }

  // Convenience: claim full
  function claimAllFees(address token, address to) external {
    uint256 bal = feeBalances[msg.sender][token];
    if (bal == 0) return;
    feeBalances[msg.sender][token] = 0;
    IERC20(token).safeTransfer(to, bal);
    emit FeeClaimed(msg.sender, token, to, bal);
  }

  // ----------------------------
  // EIP-712 helpers (pseudocode)
  // ----------------------------
  function _hashIntent(DepositIntent calldata intent) internal pure returns (bytes32) {
    bytes32 structHash = keccak256(abi.encode(
      INTENT_TYPEHASH,
      intent.user,
      intent.vault,
      intent.kol,
      intent.grossAssets,
      intent.deadline,
      intent.nonce
    ));
    return structHash;
  }

  function _verifyIntentSig(bytes32 /*intentHash*/, bytes calldata /*sig*/) internal pure returns (bool) {
    // ecrecover logic or OpenZeppelin ECDSA verify against intentSigner
    // return recovered == intentSigner;
    return true; // pseudocode placeholder
  }
}





contract :0xDAbE552a849Ae7Dafaa82484E2E0D73a9f6462E9