import { generateSealKeys, open, recipientOf, seal } from "@qorechain/qoreseal";
import { expect, test } from "vitest";

// T-0.4: seal a sample row with generated keys, then open it.
test("seal then open returns the row", () => {
  const keys = generateSealKeys();
  const row = { phone: "{phone}", note: "{note}" };
  const args = { chainId: "qorechain-diana", purpose: "data-armor" };
  const envelope = seal({
    ...args,
    recipients: [recipientOf(keys)],
    plaintext: new TextEncoder().encode(JSON.stringify(row)),
  });
  const plain = open({ ...args, envelope, keys });
  expect(JSON.parse(new TextDecoder().decode(plain))).toEqual(row);
});
