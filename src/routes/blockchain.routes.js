import express from "express";
import { web3 } from "../config/web3.js";
import { db } from "../config/db.js";

const router = express.Router();

router.post("/wallet", (req, res) => {
  const account = web3.eth.accounts.create();
  res.json(account);
});

router.get("/balance/:address", async (req, res) => {
  const balanceWei = await web3.eth.getBalance(req.params.address);
  const balanceEth = web3.utils.fromWei(balanceWei, "ether");
  res.json({ balance: balanceEth });
});

router.post("/send", async (req, res) => {
  const { to, privateKey, amount } = req.body;

  const signedTx = await web3.eth.accounts.signTransaction(
    {
      to,
      value: web3.utils.toWei(amount.toString(), "ether"),
      gas: 21000,
    },
    privateKey,
  );

  const receipt = await web3.eth.sendSignedTransaction(signedTx.rawTransaction);

  res.json({ txHash: receipt.transactionHash });
});

router.get("/tx/:hash", async (req, res) => {
  const tx = await web3.eth.getTransaction(req.params.hash);
  res.json(tx);
});

export default router; // ✅ MUST EXIST

// const express = require("express");
// const router = express.Router();
// const controller = require("../controllers/blockchain.controller");

// router.post("/wallet", controller.createWallet); // 1
// router.get("/balance/:address", controller.getBalance); // 2
// router.post("/send", controller.sendTransaction); // 3
// router.get("/tx/:hash", controller.getTransaction); // 4

// module.exports = router;
