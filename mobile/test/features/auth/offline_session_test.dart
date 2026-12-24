import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/pawmate_app.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/data/auth_session_store.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/data/pet_api.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_alarm_sync.dart';
import 'package:pawmate_mobile/features/reminders/data/reminder_alarm_scheduler.dart';
import 'package:pawmate_mobile/features/reminders/domain/reminder_alarm.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _offline = AuthApiException('Không thể kết nối tới máy chủ PawMate.');
const _rejected = AuthApiException('Revoked', statusCode: 401);
const _bannerKey = Key('connection-lost-banner');
const _loginTitle = 'Mừng bạn đã trở lại';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({
      'hasSeenOnboarding': true,
      'hasActiveSession': true,
    });
    FlutterSecureStorage.setMockInitialValues({});
  });

  testWidgets('opening the app offline keeps the person signed in', (
    tester,
  ) async {
    final api = _FakeAuthApi(_offline);
    await _pumpApp(tester, api);

    expect(find.text(_loginTitle), findsNothing);
    expect(find.byKey(_bannerKey), findsOneWidget);
    await _close(tester);
  });

  testWidgets('the app reconnects by itself', (tester) async {
    final api = _FakeAuthApi(_offline);
    await _pumpApp(tester, api);

    api.error = null;
    await tester.pump(offlineSessionRetryInterval);
    await _settle(tester);

    expect(find.byKey(_bannerKey), findsNothing);
    expect(find.text(_loginTitle), findsNothing);
    await _close(tester);
  });

  testWidgets('a session rejected after reconnecting asks to sign in', (
    tester,
  ) async {
    final api = _FakeAuthApi(_offline);
    await _pumpApp(tester, api);

    api.error = _rejected;
    await tester.pump(offlineSessionRetryInterval);
    await _settle(tester);

    expect(find.byKey(_bannerKey), findsNothing);
    expect(find.text(_loginTitle), findsOneWidget);
    await _close(tester);
  });

  test('opening the app offline keeps the reminders on the phone', () async {
    final scheduler = _FakeScheduler();
    final container = ProviderContainer(
      retry: (_, _) => null,
      overrides: [
        authSessionStoreProvider.overrideWithValue(_FakeStore()),
        authApiProvider.overrideWithValue(_FakeAuthApi(_offline)),
        reminderAlarmSchedulerProvider.overrideWithValue(scheduler),
        petBackendListProvider.overrideWith(
          (ref) async => throw const PetApiException('offline'),
        ),
      ],
    );
    addTearDown(container.dispose);
    final subscription = container.listen(
      reminderAlarmSyncProvider,
      (_, _) {},
      onError: (_, _) {},
    );
    addTearDown(subscription.close);

    await expectLater(
      container.read(reminderAlarmSyncProvider.future),
      throwsA(isA<PetApiException>()),
    );
    expect(scheduler.replaceCalls, 0);
  });
}

Future<void> _pumpApp(WidgetTester tester, _FakeAuthApi api) async {
  await tester.pumpWidget(
    ProviderScope(
      retry: (_, _) => null,
      overrides: [
        authSessionStoreProvider.overrideWithValue(_FakeStore()),
        authApiProvider.overrideWithValue(api),
        reminderAlarmSchedulerProvider.overrideWithValue(_FakeScheduler()),
        petBackendListProvider.overrideWith(
          (ref) async => throw const PetApiException('offline'),
        ),
      ],
      child: const PawMateApp(),
    ),
  );
  await _settle(tester);
}

// The app polls while offline, so it never settles on its own.
Future<void> _settle(WidgetTester tester) async {
  for (var frame = 0; frame < 20; frame++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}

Future<void> _close(WidgetTester tester) async {
  await tester.pumpWidget(const SizedBox.shrink());
  await tester.pump(const Duration(seconds: 1));
}

class _FakeStore extends AuthSessionStore {
  _FakeStore() : super(const FlutterSecureStorage());

  AuthSession? session = _session(accessExpiresIn: const Duration(hours: -1));

  @override
  Future<AuthSession?> read() async => session;

  @override
  Future<void> save(AuthSession session) async => this.session = session;

  @override
  Future<void> clear() async => session = null;
}

class _FakeAuthApi extends AuthApi {
  _FakeAuthApi(this.error) : super(Dio());

  AuthApiException? error;

  @override
  Future<AuthSession> refresh({required String refreshToken}) async {
    if (error != null) throw error!;
    return _session(accessExpiresIn: const Duration(minutes: 15));
  }
}

class _FakeScheduler implements ReminderAlarmScheduler {
  int replaceCalls = 0;

  @override
  Future<void> replaceAll(List<ReminderAlarm> alarms) async =>
      replaceCalls += 1;
}

AuthSession _session({required Duration accessExpiresIn}) {
  final now = DateTime.now().toUtc();
  return AuthSession(
    user: const AuthUser(
      id: 'user',
      email: 'user@pawmate.test',
      authProvider: 'email',
      emailVerified: true,
    ),
    accessToken: 'access',
    refreshToken: 'refresh',
    accessTokenExpiresAt: now.add(accessExpiresIn).toIso8601String(),
    refreshTokenExpiresAt: now.add(const Duration(days: 30)).toIso8601String(),
  );
}
