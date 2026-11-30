#!/usr/bin/env bash
set -euo pipefail

# Tamper with a block in a replica's chain.json without recalculating hashes (scenario T08).
# Usage: ./scripts/tamper-replica.sh [service] [block_index] [new_owner]
# Example: ./scripts/tamper-replica.sh node-replica-1 1 "Adulterado"

SERVICE="${1:-node-replica-1}"
BLOCK_INDEX="${2:-1}"
TAMPERED_OWNER="${3:-Adulterado}"

docker compose exec -T "$SERVICE" node -e '
  const fs = require("fs");
  const idx = Number(process.argv[1]);
  const tamperedOwner = process.argv[2];
  const filePath = "/data/chain.json";

  const chain = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!Number.isInteger(idx) || idx < 1 || idx >= chain.length) {
    console.error(`Invalid block index ${idx}. Chain has ${chain.length} block(s) (valid range: 1..${chain.length - 1}).`);
    process.exit(1);
  }

  const block = chain[idx];
  const field = "owner" in block.data ? "owner" : "newOwner" in block.data ? "newOwner" : null;
  if (!field) {
    console.error(`Block ${idx} has neither data.owner nor data.newOwner.`);
    process.exit(1);
  }

  const previous = block.data[field];
  block.data[field] = tamperedOwner;
  fs.writeFileSync(filePath, JSON.stringify(chain, null, 2));
  console.log(`Tampered ${filePath} on block ${idx}: data.${field} "${previous}" -> "${tamperedOwner}"`);
' "$BLOCK_INDEX" "$TAMPERED_OWNER"

echo "Done on $SERVICE. Check GET /status to see INVALID_HASH, or run 'docker compose restart $SERVICE' to self-heal."
