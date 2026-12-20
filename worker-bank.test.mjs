// BANK manual payout tests: cleanBankDetails + maskAccount (worker.js exports)
import assert from "node:assert";
import { cleanBankDetails, maskAccount } from "./worker.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const d = cleanBankDetails({ name: "A B Perera", bank: "BOC", branch: "Kandy", account: "1234 5678-9012" });
ok(d && d.account === "123456789012", "account digits cleaned");
ok(d.bank === "BOC" && d.branch === "Kandy", "bank/branch kept");
ok(cleanBankDetails({ name: "A B", bank: "BOC", account: "123" }) === null, "short account rejected");
ok(cleanBankDetails({ name: "A B", bank: "BOC", account: "123456789012345678901" }) === null, "long account rejected");
ok(cleanBankDetails({ name: "", bank: "BOC", account: "12345678" }) === null, "name required");
ok(cleanBankDetails({ name: "A B", bank: "", account: "12345678" }) === null, "bank required");
ok(cleanBankDetails(null) === null, "null rejected");
ok(maskAccount("123456789012") === "•••9012", "masked last4");
ok(maskAccount("12") === "•••", "short masked");
console.log(`worker-bank: ${n} passed`);
