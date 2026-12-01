import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { PENDING_STATE_RECIPES as historical, validatePendingStateRecipes as validateHistorical } from './day137-pending-state-recipes-r21.mjs';

// Preserve the hashed R21 proposal and correct only the request contract here.
export const PENDING_STATE_RECIPES = structuredClone(historical);
const mark = PENDING_STATE_RECIPES.find(r => r.id === 'ADOPTION_CHAT:membership_revoked').actions.find(a => a.id === 'mark-read');
mark.payload = { throughMessageId: '{{messageId}}' };

export function validatePendingStateRecipes({ root, recipes = PENDING_STATE_RECIPES } = {}) {
  const result = validateHistorical({ root, recipes });
  const action = recipes.find(r => r.id === 'ADOPTION_CHAT:membership_revoked').actions.find(a => a.id === 'mark-read');
  const sourcePath = 'backend/src/services/adoption/adoption-chat-service.ts';
  const source = fs.readFileSync(path.join(root ?? path.resolve(import.meta.dirname, '../../..'), sourcePath), 'utf8');
  assert(source.includes("['throughMessageId']"), 'NATIVE_MARK_READ_CONTRACT_CHANGED');
  assert.deepEqual(action.payload, { throughMessageId: '{{messageId}}' }, 'NATIVE_MARK_READ_PAYLOAD_MISMATCH');
  return { ...result, revision: 'R22', markReadContract: 'throughMessageId',
    markReadSourceSha256: createHash('sha256').update(source).digest('hex') };
}
