import { type UserRecord } from './auth-service';

// The day the terms or the privacy policy last changed in a way people must
// accept again. Changing it makes every user see the consent screen.
export const CURRENT_TERMS_VERSION = '2026-12-23';

export const pendingTermsVersion = (user: Pick<UserRecord, 'termsVersion'>) =>
  user.termsVersion === CURRENT_TERMS_VERSION
    ? undefined
    : CURRENT_TERMS_VERSION;
