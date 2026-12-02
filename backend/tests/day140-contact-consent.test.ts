import {
  toRescueCaseDetail,
  toRescueCaseSummary,
} from '../src/services/rescue/rescue-read-mapper';
import {
  makeRescueCase,
  OWNER_USER_ID,
} from './helpers/rescue-read-fixtures';

// D140-T05: v1 has no consent version store. The only consent is the
// per-case contact preference, and the server must never widen disclosure
// from it: granting or revoking phone consent leaves every public shape equal.
const OTHER_USER_ID = '00000000-0000-4000-8000-0000000000ff';
const VIEWERS = [undefined, OWNER_USER_ID, OTHER_USER_ID] as const;

describe('Day 140 contact consent', () => {
  it.each(VIEWERS)('grant and revoke produce the same public detail for viewer %s', (viewer) => {
    const granted = makeRescueCase({ contactPreference: 'phone_with_consent' });
    const revoked = makeRescueCase({ contactPreference: 'in_app' });

    expect(toRescueCaseDetail(granted, viewer)).toEqual(
      toRescueCaseDetail(revoked, viewer),
    );
    expect(
      toRescueCaseSummary({ rescueCase: granted }, viewer),
    ).toEqual(toRescueCaseSummary({ rescueCase: revoked }, viewer));
  });

  it.each(VIEWERS)('never grants private contact access to viewer %s', (viewer) => {
    const detail = toRescueCaseDetail(
      makeRescueCase({ contactPreference: 'phone_with_consent' }),
      viewer,
    );
    const json = JSON.stringify(detail);

    expect(detail.viewerPermissions.canViewPrivateContact).toBe(false);
    expect(json).not.toContain('contactPreference');
    expect(json).not.toMatch(/phone/i);
  });
});
