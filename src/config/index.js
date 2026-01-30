import dotenv from "dotenv";

dotenv.config();

export default {
  port: process.env.PORT || 3001,
  nodeEnv: process.env.NODE_ENV || "development",

  // Database
  db: {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || "yieldo",
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "123456",
  },

  // Blockchain
  chain: {
    rpcUrl: process.env.RPC_URL || "http://localhost:8545",
    chainId: parseInt(process.env.CHAIN_ID || "1"),
    routerAddress: process.env.ROUTER_ADDRESS || "",
    intentSignerPrivateKey: process.env.INTENT_SIGNER_PRIVATE_KEY || "",
  },

  // Auth
  jwtSecret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
  siweDomain: process.env.SIWE_DOMAIN || "localhost:3001",

  // Lagoon
  lagoon: {
    subgraphUrl: process.env.LAGOON_SUBGRAPH_URL || "",
    apiUrl: process.env.LAGOON_API_URL || "",
  },

  // Price feeds
  priceFeeds: {
    chainlink: {
      usdc: process.env.CHAINLINK_USDC_FEED || "",
      eth: process.env.CHAINLINK_ETH_FEED || "",
    },
  },
};
