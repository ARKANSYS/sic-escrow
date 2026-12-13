import assert from "node:assert/strict";

const CONTRACT = "0x6a156bb17046cb941b79ac7691b242163f98a472";
const RPC = process.env.BASE_RPC || "https://mainnet.base.org";
const STATUS_NAMES = ["None", "Open", "Assigned", "Submitted", "Disputed", "Accepted", "Refunded", "Resolved", "Cancelled"];

async function rpcBatch(calls) {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(calls.map((c, i) => ({ jsonrpc: "2.0", id: i + 1, method: "eth_call", params: [{ to: CONTRACT, data: c }, "latest"] })))
  });
  const json = await res.json();
  return json.sort((a, b) => a.id - b.id).map(x => x.result);
}

const [verHex, nextIdHex] = await rpcBatch(["0xffa1ad74", "0xfdc3d8d7"]);
const ver = Buffer.from(verHex.slice(130, 130 + Number(BigInt("0x" + verHex.slice(66, 130))) * 2), "hex").toString();
const nextId = Number(BigInt(nextIdHex));

console.log(`Contract : ${CONTRACT}`);
console.log(`Version  : ${ver}`);
console.log(`Next ID  : ${nextId}`);
assert.ok(ver.startsWith("SICEscrow-"), "Unexpected version format");
assert.ok(nextId >= 5, "Expected at least 4 existing tasks");

const taskCalls = [1, 2, 3, 4].map(id => "0x1d65e77e" + id.toString(16).padStart(64, "0"));
const tasksHex = await rpcBatch(taskCalls);

tasksHex.forEach((hex, idx) => {
  const statusIdx = Number(BigInt("0x" + hex.slice(2 + 7 * 64, 2 + 8 * 64)));
  const status = STATUS_NAMES[statusIdx];
  const poster = "0x" + hex.slice(2 + 24, 2 + 64);
  const worker = "0x" + hex.slice(2 + 64 + 24, 2 + 128);
  console.log(`Task #${idx + 1}  : ${status} | Poster: ${poster.slice(0, 10)}... | Worker: ${worker.slice(0, 10)}...`);
  assert.equal(status, "Accepted", `Task #${idx + 1} should be Accepted`);
});

console.log("\n[PASS] All live Base Mainnet checks succeeded.");
