import axios from "axios";
import { prisma } from "../db/prisma";

type LagoonVault = {
  address: string;
  partner: string;
  chainId: number;
  name: string;
  asset: string;
  decimals: number;
};

export async function syncVaults() {
  const { data } = await axios.get(process.env.LAGOON_VAULTS_JSON!);

  for (const v of data.vaults as LagoonVault[]) {
    await prisma.vault.upsert({
      where: {
        address: v.address, // MUST be unique
      },
      update: {
        name: v.name,
        partner: v.partner,
      },
      create: {
        address: v.address,
        partner: v.partner,
        chainId: v.chainId,
        name: v.name,
        asset: v.asset,
        decimals: v.decimals,
      },
    });
  }
}
