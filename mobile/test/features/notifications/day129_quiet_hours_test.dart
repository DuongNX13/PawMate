import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/preferences/domain/preference_models.dart';

// Day 129 RC smoke: the notification center claimed "Đang trong giờ nghỉ
// (22:00 - 07:00)" at 15:22 for an account without quiet hours. The banner
// must follow the user's own preference and the current local time.
NotificationPreferences _prefs({
  bool enabled = true,
  String? start = '22:00',
  String? end = '07:00',
}) => NotificationPreferences(
  userId: 'u1',
  version: 1,
  nearbyLostCases: true,
  chatMessages: true,
  adoptionUpdates: true,
  quietHoursEnabled: enabled,
  quietHoursStart: enabled ? start : null,
  quietHoursEnd: enabled ? end : null,
  updatedAt: DateTime.utc(2026, 11, 30),
);

DateTime _at(int hour, [int minute = 0]) =>
    DateTime(2026, 11, 30, hour, minute);

void main() {
  test('not quiet when the user has quiet hours off', () {
    expect(isWithinQuietHours(_prefs(enabled: false), _at(23)), isFalse);
  });

  test('not quiet when preferences are unavailable', () {
    expect(isWithinQuietHours(null, _at(23)), isFalse);
  });

  test('overnight window covers late evening and early morning only', () {
    final prefs = _prefs();
    expect(isWithinQuietHours(prefs, _at(15, 22)), isFalse);
    expect(isWithinQuietHours(prefs, _at(21, 59)), isFalse);
    expect(isWithinQuietHours(prefs, _at(22)), isTrue);
    expect(isWithinQuietHours(prefs, _at(3)), isTrue);
    expect(isWithinQuietHours(prefs, _at(6, 59)), isTrue);
    expect(isWithinQuietHours(prefs, _at(7)), isFalse);
  });

  test('same-day window uses start inclusive and end exclusive', () {
    final prefs = _prefs(start: '13:00', end: '14:30');
    expect(isWithinQuietHours(prefs, _at(12, 59)), isFalse);
    expect(isWithinQuietHours(prefs, _at(13)), isTrue);
    expect(isWithinQuietHours(prefs, _at(14, 29)), isTrue);
    expect(isWithinQuietHours(prefs, _at(14, 30)), isFalse);
  });
}
