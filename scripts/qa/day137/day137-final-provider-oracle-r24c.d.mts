export const REQUIRED: string[];
export const ROLES: string[];
export function validateSqlTimestampContext(context: unknown): void;
export function validateFinalProviderCase(value: unknown): void;
export function validateFinalProviderPacket(value: unknown, identity: { runId: string; sourceFingerprint: string; producerHash: string }): {
  verdict: 'PASS_FIFTEEN_NATIVE_CASE_ORACLES_ONLY';
  nativeCases: 15;
  fullDay137Acceptance: false;
};
