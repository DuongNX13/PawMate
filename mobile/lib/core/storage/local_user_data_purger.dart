import 'package:shared_preferences/shared_preferences.dart';

/// Removes account-owned data kept on the device when a session ends, so the
/// next account on the same phone never inherits it (Day 139 policy).
abstract interface class LocalUserDataPurger {
  Future<void> purge();
}

/// Bumped on every purge. Writes queued before a purge compare against it and
/// drop themselves, so a late save cannot bring a purged draft back.
abstract final class LocalUserDataEpoch {
  static int _value = 0;

  static int get current => _value;

  static void advance() => _value += 1;
}

class SharedPreferencesLocalUserDataPurger implements LocalUserDataPurger {
  const SharedPreferencesLocalUserDataPurger();

  static const accountScopedKeyPrefixes = [
    'pawmate.adoption.',
    'onboardingDraft',
  ];

  @override
  Future<void> purge() async {
    LocalUserDataEpoch.advance();
    final preferences = await SharedPreferences.getInstance();
    final ownedKeys = preferences.getKeys().where(
      (key) => accountScopedKeyPrefixes.any(key.startsWith),
    );
    for (final key in ownedKeys.toList(growable: false)) {
      await preferences.remove(key);
    }
  }
}
