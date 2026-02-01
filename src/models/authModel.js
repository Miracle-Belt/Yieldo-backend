import jwt from "jsonwebtoken";
import { SiweMessage } from "siwe";
import config from "../config/index.js";
import pool from "../db/connection.js";
import { getAddress } from "ethers";

export function createSiweMessage({ address, chainId }) {
  const checksumAddress = getAddress(address);

  const message = new SiweMessage({
    domain: config.siweDomain,
    address: checksumAddress,
    statement: "Sign in to Yieldo",
    uri: `https://${config.siweDomain}`,
    version: "1",
    chainId: chainId || config.chain.chainId,
    nonce: Math.random().toString(36).substring(2, 15),
  });
  console.log(message, "message-----");

  return {
    message: message.prepareMessage(),
    nonce: message.nonce,
  };
}

export async function verifySiweAndIssueJwt({ message, signature }) {
  const siweMessage = new SiweMessage(message);
  const fields = await siweMessage.verify({ signature });

  if (!fields.success) {
    return { error: "Invalid signature", statusCode: 401 };
  }

  // Get or create KOL profile
  const address = fields.data.address.toLowerCase();
  let result = await pool.query(
    "SELECT id FROM kol_profiles WHERE wallet_address = $1",
    [address],
  );

  let kolId;
  if (result.rows.length === 0) {
    const handle = `kol_${address.slice(2, 10)}`;
    const insertResult = await pool.query(
      `INSERT INTO kol_profiles (wallet_address, handle, display_name)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [address, handle, `KOL ${address.slice(0, 6)}...${address.slice(-4)}`],
    );
    kolId = insertResult.rows[0].id;
  } else {
    kolId = result.rows[0].id;
  }

  const token = jwt.sign(
    {
      address,
      kolId,
      type: "kol",
    },
    config.jwtSecret,
    { expiresIn: "7d" },
  );

  return { token, address, kolId };
}
