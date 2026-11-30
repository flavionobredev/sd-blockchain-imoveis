import { createGenesisBlock, proposeBlock, type Chain, type NewOperation } from '@sd/chain-core';

/** Builds a valid chain by applying the operations in order. */
export function buildChain(...operations: NewOperation[]): Chain {
  let chain: Chain = [createGenesisBlock()];
  operations.forEach((operation, position) => {
    const timestamp = new Date(Date.UTC(2026, 10, 27, 12, position)).toISOString();
    const result = proposeBlock(chain, operation, timestamp);
    if (!result.ok) throw new Error(result.error.message);
    chain = [...chain, result.value];
  });
  return chain;
}

export const registration = (propertyId: string, owner = 'Maria Silva', address = 'Rua A, 100'): NewOperation => ({
  operation: 'REGISTRATION',
  propertyId,
  address,
  owner,
});

export const transfer = (propertyId: string, newOwner: string): NewOperation => ({
  operation: 'TRANSFER',
  propertyId,
  newOwner,
});
