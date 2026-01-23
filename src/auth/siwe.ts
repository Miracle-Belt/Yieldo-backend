// auth/siwe.ts
import { SiweMessage } from "siwe";

export function verifySiwe(message: string, signature: string) {
  const siwe = new SiweMessage(message);
  return siwe.verify({ signature });
}
