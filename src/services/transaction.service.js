const web3 = require("../config/web3");

exports.sendEth = async (from, to, privateKey, amountEth) => {
  const tx = {
    to,
    value: web3.utils.toWei(amountEth.toString(), "ether"),
    gas: 21000,
  };

  const signedTx = await web3.eth.accounts.signTransaction(tx, privateKey);

  const receipt = await web3.eth.sendSignedTransaction(signedTx.rawTransaction);

  return receipt.transactionHash;
};
