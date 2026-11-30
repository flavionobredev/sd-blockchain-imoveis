import type { NodeConfig, NodeRole } from '../config/node-config';
import { ApiError } from './api-error';

/** Rejects requests that only make sense on the other role. */
export function assertRole(config: NodeConfig, required: NodeRole): void {
  if (config.role === required) return;
  throw new ApiError(required === 'coordinator' ? 'NOT_COORDINATOR' : 'NOT_REPLICA');
}
