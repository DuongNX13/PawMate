import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/core/storage/secure_storage_service.dart';
import 'package:pawmate_mobile/core/storage/local_user_data_purger.dart';
import 'package:pawmate_mobile/features/adoption/data/adoption_request_chat_draft_store.dart';
import 'package:pawmate_mobile/features/adoption/data/adoption_saved_listing_store.dart';
import 'package:pawmate_mobile/features/adoption/domain/adoption_request_chat_models.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/data/auth_session_store.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Day 139: account A's private adoption answers and saved listings stayed on
// the device after logout, so account B on the same phone inherited them.
void main() {
  final now = DateTime.utc(2026, 11, 30, 8);

  setUp(() => SharedPreferences.setMockInitialValues({}));

  Future<void> seedUserA() async {
    final drafts = SharedPreferencesAdoptionRequestChatDraftStore();
    await drafts.saveRequestDraft(
      userId: 'user-a',
      listingId: 'listing-1',
      draft: const AdoptionRequestDraft(livingCondition: 'Nhà riêng Q7'),
    );
    await drafts.saveChatDraft(
      userId: 'user-a',
      threadId: 'thread-1',
      draft: const AdoptionChatDraft(body: 'SĐT của tôi 0900000000'),
    );
    await SharedPreferencesAdoptionSavedListingStore().writeAll({'listing-1'});
  }

  Future<List<String>> adoptionKeys() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.reload();
    return prefs
        .getKeys()
        .where((k) => k.startsWith('pawmate.adoption.'))
        .toList();
  }

  test(
    'logout removes the signed-out user adoption data from the device',
    () async {
      await seedUserA();
      expect(await adoptionKeys(), isNotEmpty);

      final coordinator = AuthSessionCoordinator(
        _Store(_session()),
        _Api(),
        now: () => now,
      );
      await coordinator.logout();

      expect(await adoptionKeys(), isEmpty);
    },
  );

  test('logout also removes the pre-login onboarding pet draft', () async {
    SharedPreferences.setMockInitialValues({
      'onboardingDraftPetName': 'Kem',
      'onboardingDraftBreed': 'Poodle',
      'onboardingDraftAge': '2',
      'onboardingDraftPhotoPath': '/cache/kem.jpg',
      'hasSeenOnboarding': true,
    });
    final coordinator = AuthSessionCoordinator(
      _Store(_session()),
      _Api(),
      now: () => now,
    );

    await coordinator.logout();

    final prefs = await SharedPreferences.getInstance();
    expect(
      prefs.getKeys().where((k) => k.startsWith('onboardingDraft')),
      isEmpty,
    );
    expect(prefs.getBool('hasSeenOnboarding'), isTrue);
  });

  test(
    'a cold start without any session keeps the pre-login onboarding draft',
    () async {
      SharedPreferences.setMockInitialValues({'onboardingDraftPetName': 'Kem'});
      final coordinator = AuthSessionCoordinator(
        _Store(null),
        _Api(),
        now: () => now,
      );

      expect(await coordinator.readValidSession(), isNull);

      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getString('onboardingDraftPetName'), 'Kem');
    },
  );

  test('local session expiry also removes adoption data', () async {
    await seedUserA();
    final coordinator = AuthSessionCoordinator(
      _Store(null),
      _Api(),
      now: () => now,
    );

    await coordinator.clearSession();

    expect(await adoptionKeys(), isEmpty);
  });

  test(
    'a draft save still queued at logout cannot bring the draft back',
    () async {
      final drafts = SharedPreferencesAdoptionRequestChatDraftStore();
      final lateSave = drafts.saveChatDraft(
        userId: 'user-a',
        threadId: 'thread-1',
        draft: const AdoptionChatDraft(body: 'gõ dở lúc đăng xuất'),
      );
      // The purge lands before the queued write runs: the write must drop itself.
      LocalUserDataEpoch.advance();
      await lateSave;

      expect(await adoptionKeys(), isEmpty);
    },
  );

  test('data restored from a backup without its session is removed', () async {
    // iOS keeps UserDefaults in backups but the Keychain session is
    // this-device-only, so a restore brings drafts back with no session.
    SharedPreferences.setMockInitialValues({
      'hasActiveSession': true,
      'authSessionSignedOut': false,
      'pawmate.adoption.chat.v1.restored': '{"body":"A"}',
      'onboardingDraftPetName': 'Kem',
    });
    final coordinator = AuthSessionCoordinator(
      _Store(null),
      _Api(),
      markerStore: SharedPreferencesAuthSessionMarkerStore(),
      now: () => now,
    );

    expect(await coordinator.readValidSession(), isNull);

    final prefs = await SharedPreferences.getInstance();
    expect(await adoptionKeys(), isEmpty);
    expect(prefs.getString('onboardingDraftPetName'), isNull);
  });

  test('iOS Keychain session never leaves this device', () {
    final container = ProviderContainer();
    addTearDown(container.dispose);
    final storage = container.read(secureStorageProvider);
    expect(
      storage.iOptions.accessibility,
      KeychainAccessibility.first_unlock_this_device,
    );
  });

  test('Android excludes app data from cloud backup and device transfer', () {
    final manifest = File(
      'android/app/src/main/AndroidManifest.xml',
    ).readAsStringSync();
    expect(manifest, contains('android:allowBackup="false"'));
    expect(
      manifest,
      contains('android:dataExtractionRules="@xml/data_extraction_rules"'),
    );

    final rules = File(
      'android/app/src/main/res/xml/data_extraction_rules.xml',
    );
    expect(rules.existsSync(), isTrue);
    final xml = rules.readAsStringSync();
    expect(xml, contains('<cloud-backup>'));
    expect(xml, contains('<device-transfer>'));
  });
}

class _Store extends AuthSessionStore {
  _Store(this.session) : super(const FlutterSecureStorage());

  AuthSession? session;

  @override
  Future<AuthSession?> read() async => session;

  @override
  Future<void> clear() async => session = null;

  @override
  Future<void> save(AuthSession value) async => session = value;
}

class _Api extends AuthApi {
  _Api() : super(Dio());

  @override
  Future<void> logout({required String refreshToken}) async {}
}

AuthSession _session() => const AuthSession(
  user: AuthUser(
    id: 'user-a',
    email: 'a@pawmate.test',
    authProvider: 'email',
    emailVerified: true,
  ),
  accessToken: 'access',
  refreshToken: 'refresh',
  accessTokenExpiresAt: '2026-11-30T09:00:00Z',
  refreshTokenExpiresAt: '2026-12-30T08:00:00Z',
);
