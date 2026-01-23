// indexer/lagoonSubgraph.ts
import axios from "axios";

export async function fetchDeposits(fromBlock: number) {
  const query = `
    {
      deposits(where:{ block_gte:${fromBlock} }) {
        id
        user
        vault
        assets
        block
      }
    }
  `;

  const res = await axios.post(process.env.LAGOON_SUBGRAPH!, { query });
  return res.data.data.deposits;
}
