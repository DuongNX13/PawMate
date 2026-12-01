// Stage data only. Widget keys identify existing controls; Android must still
// expose a unique accessible name and the daemon must witness activation.
const click = label => ({kind: 'activate', label});
const keyed = key => ({kind: 'activate', key});
const type = (field, value, mode = 'append', nativeHint) => ({kind: 'type', key: field, field, value, mode,nativeHint});
const fixture = name => ({kind: 'fixture', fixture: name});
// Android TalkBack's native down-then-left gesture for system Back when the
// foreground is the actual IME or a sheet with no explicit close button.
const back = foreground => ({kind: 'dismiss', foreground});
const password = 'FixtureQa1!';

export const talkBackRecipes = Object.freeze({
  'TB-AUTH': {
    'onboarding-empty': [],
    'onboarding-validation': [keyed('onboarding-continue-button')],
    'register-empty-disabled': [
      type('onboarding-pet-name-field', 'Mochi'), back('ime'),
      type('onboarding-breed-field', 'Golden'), back('ime'),
      type('onboarding-age-field', '2'), back('ime'), keyed('onboarding-continue-button'),
    ],
    'register-valid-enabled': [
      type('register-email-field', 'fixture@example.test'), back('ime'),
      type('register-phone-field', '0900000000'), back('ime'),
      type('register-password-field', password), back('ime'),
      type('register-confirm-password-field', password), back('ime'),
    ],
    'register-error-retains-form': [keyed('register-submit-button')],
  },
  'TB-VET': {
    'vet-location-denied': [],
    'vet-manual-list-fallback': [click('Xem dạng danh sách')],
    'vet-detail': [keyed('vet-list-card-qa-clinic')],
    'vet-review-sheet-empty': [keyed('review-list-open-button')],
    'vet-review-closed': [back('overlay')],
    'vet-back-to-list': [click('Quay lại')],
    'vet-location-fixture-granted': [
      fixture('vet-granted-response'), click('Xem trên bản đồ'), click('Lấy lại vị trí hiện tại'),
    ],
  },
  'TB-HEALTH': {
    'health-timeline': [],
    'reminder-calendar': [keyed('health-reminder-hero')],
    'reminder-editor-empty': [click('Thêm lịch'), type('reminder-create-title-field', '', 'replace','Tiêu đề'), back('ime')],
    'reminder-api-validation': [keyed('reminder-create-save-button')],
    'reminder-saved': [
      type('reminder-create-title-field', 'QA Reminder Mochi','append','Tiêu đề'), back('ime'), keyed('reminder-create-save-button'),
    ],
    'reminder-cancel-no-write': [click('Thêm lịch'), back('overlay')],
  },
  'TB-NOTIFICATIONS': {
    'notifications-error': [],
    'retry-empty': [fixture('notification-empty-response'), click('Thử lại')],
    'notification-settings': [keyed('notification-settings-button')],
    'settings-back': [click('Quay lại')],
    'notifications-list': [fixture('notification-data-response')],
    'notification-opens-calendar': [keyed('notification-card-qa-health')],
  },
  'TB-RESCUE': {
    'home-collapsed': [],
    'home-expanded': [keyed('rescue-nearby-toggle')],
    'home-recollapsed': [keyed('rescue-nearby-toggle')],
    'case-selected': [keyed('rescue-marker-{rescueId}')],
    'case-detail': [keyed('rescue-selected-details')],
    'back-retains-selection': [click('Quay lại')],
    'selection-cleared': [keyed('rescue-selected-close')],
  },
  'TB-ADOPTION-CHAT': {
    'adoption-profile': [],
    'my-adoption-requests': [
      click('Quay lại'), keyed('adoption-filter-button'), keyed('adoption-my-requests-button'),
    ],
    'shelter-chat': [keyed('my-adoption-request-chat-qa-request')],
    'chat-quick-reply-draft': [keyed('adoption-chat-quick-reply-0')],
    'chat-quick-reply-sent': [keyed('adoption-chat-send')],
    'chat-composed-message-sent': [
      type('adoption-chat-composer', 'QA Mochi','append','Viết tin nhắn…'), back('ime'), keyed('adoption-chat-send'),
    ],
    'chat-back-to-adoption': [click('Quay lại')],
  },
});
