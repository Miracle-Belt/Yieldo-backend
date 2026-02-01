import * as authModel from "../models/authModel.js";
import * as authView from "../views/authView.js";

export async function siweStart(req, res) {
  try {
    const { address, chainId } = req.body;
    if (!address) {
      return res.status(400).json({ error: "Address required" });
    }

    const result = authModel.createSiweMessage({ address, chainId });

    res.json(authView.siweStart(result));
  } catch (error) {
    console.error("SIWE start error:", error);
    res.status(500).json({ error: "Failed to generate SIWE message" });
  }
}

export async function siweVerify(req, res) {
  try {
    const { message, signature } = req.body || {};

    if (!message || !signature) {
      return res.status(400).json({ error: "Message and signature required" });
    }

    const result = await authModel.verifySiweAndIssueJwt({
      message,
      signature,
    });
    if (result?.error && result.statusCode) {
      return res.status(result.statusCode).json(authView.siweVerify(result));
    }

    res.json(authView.siweVerify(result));
    console.log(result, "result");
  } catch (error) {
    console.error("SIWE verify error:", error);
    res.status(500).json({ error: "Failed to verify signature" });
  }
}
