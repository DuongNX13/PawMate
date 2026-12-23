/// The terms this build shows at registration. Must match
/// CURRENT_TERMS_VERSION in the backend; an older build still registers, and
/// the server then asks for consent after sign-in.
const currentTermsVersion = '2026-12-23';

/// Must match MINIMUM_AGE in the backend's legal pages.
const minimumUserAge = 16;
