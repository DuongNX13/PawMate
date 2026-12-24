import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:pawmate_mobile/app/pawmate_app.dart';
import 'package:pawmate_mobile/app/router/app_router.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/data/auth_session_store.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_alarm_sync.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../test_support/ui_test_helpers.dart';

void main() {
  for (final (from, to) in const [
    ('/pets', '/notifications?returnTo=%2Fpets'),
    ('/pets', '/vets/list'),
    ('/pets', '/adoption'),
    ('/profile', '/vets/list'),
    ('/profile', '/notifications?returnTo=%2Fprofile'),
    ('/profile', '/pets/list'),
    ('/pets', '/health/reminders'),
  ]) {
    _testApp('BUG-019 Back on $to returns to $from', (tester) async {
      final router = await _pumpApp(tester, signedIn: true);
      await _open(tester, router, from);
      await _open(tester, router, to);

      expect(await _back(tester), isTrue);
      expect(_path(router), from);
    });
  }

  _testApp('BUG-019 Back walks several screens home and then exits', (
    tester,
  ) async {
    final router = await _pumpApp(tester, signedIn: true);
    await _open(tester, router, '/pets');
    await _open(tester, router, '/adoption');
    await _open(tester, router, '/vets/list');

    expect(await _back(tester), isTrue);
    expect(_path(router), '/adoption');
    expect(await _back(tester), isTrue);
    expect(_path(router), '/pets');
    expect(await _back(tester), isFalse);
    expect(_path(router), '/pets');
  });

  _testApp('BUG-019 a screen opened from outside goes back home', (
    tester,
  ) async {
    final router = await _pumpApp(tester, signedIn: true);
    // Creating a pet replaces every page with the new profile.
    await _open(tester, router, '/pets/milo');

    expect(await _back(tester), isTrue);
    expect(_path(router), '/pets');
  });

  _testApp('BUG-019 Back closes pushed pages and dialogs first', (
    tester,
  ) async {
    final router = await _pumpApp(tester, signedIn: true);
    await _open(tester, router, '/pets');
    await _open(tester, router, '/vets/list');
    router.push('/pets/create').ignore();
    await tester.pumpAndSettle();

    expect(await _back(tester), isTrue);
    expect(_path(router), '/vets/list');
    expect(router.canPop(), isFalse);
  });

  _testApp('BUG-019 Back on a tab leaves the app', (tester) async {
    final router = await _pumpApp(tester, signedIn: true);
    await _open(tester, router, '/pets');
    await _open(tester, router, '/profile');

    expect(await _back(tester), isFalse);
  });

  _testApp('BUG-019 Back on sign up keeps the pet typed in the intro', (
    tester,
  ) async {
    final router = await _pumpApp(tester, signedIn: false);
    expect(_path(router), '/onboarding');
    await tester.enterText(find.byType(TextFormField).first, 'Milo');
    await tester.ensureVisible(
      find.byKey(const ValueKey('onboarding-continue-button')),
    );
    await tester.tap(find.byKey(const ValueKey('onboarding-continue-button')));
    await tester.pumpAndSettle();
    expect(_path(router), '/auth/register');

    expect(await _back(tester), isTrue);
    expect(_path(router), '/onboarding');
    expect(find.widgetWithText(TextFormField, 'Milo'), findsOneWidget);
  });

  _testApp('BUG-019 Back after signing out never reopens the account', (
    tester,
  ) async {
    final router = await _pumpApp(tester, signedIn: true);
    await _open(tester, router, '/pets');
    await _open(tester, router, '/vets/list');
    await _open(tester, router, '/auth/login');

    expect(await _back(tester), isFalse);
    expect(_path(router), '/auth/login');
  });

  _testApp('BUG-019 Android 16 always hands Back to the app', (tester) async {
    final handled = <Object?>[];
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'SystemNavigator.setFrameworkHandlesBack') {
          handled.add(call.arguments);
        }
        return null;
      },
    );
    addTearDown(
      () => tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        null,
      ),
    );
    final router = await _pumpApp(tester, signedIn: true);
    await _open(tester, router, '/pets');
    await _open(tester, router, '/vets/list');

    expect(handled, isNotEmpty);
    expect(handled, everyElement(isTrue));
  });
}

/// Closes the app before the leftover timer check at the end of a test.
void _testApp(String description, WidgetTesterCallback body) {
  testWidgets(description, (tester) async {
    await body(tester);
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump(const Duration(seconds: 1));
  });
}

String _path(GoRouter router) => router.state.uri.path;

Future<void> _open(WidgetTester tester, GoRouter router, String to) async {
  router.go(to);
  await tester.pumpAndSettle();
}

/// The system Back button; false means Android closes the app.
Future<bool> _back(WidgetTester tester) async {
  final handled = await tester.binding.handlePopRoute();
  await tester.pumpAndSettle();
  return handled;
}

Future<GoRouter> _pumpApp(WidgetTester tester, {required bool signedIn}) async {
  SharedPreferences.setMockInitialValues({'hasSeenOnboarding': signedIn});
  await setTestViewport(tester, size: const Size(390, 844));
  await tester.pumpWidget(
    ProviderScope(
      retry: (_, _) => null,
      overrides: [
        authSessionStoreProvider.overrideWithValue(
          _SessionStore(signedIn ? _session() : null),
        ),
        authApiProvider.overrideWithValue(_AuthApi()),
        petBackendListProvider.overrideWith((ref) async => const [_milo]),
        reminderAlarmSyncProvider.overrideWith((ref) async {}),
      ],
      child: const PawMateApp(),
    ),
  );
  await tester.pumpAndSettle();
  return ProviderScope.containerOf(
    tester.element(find.byType(PawMateApp)),
  ).read(appRouterProvider);
}

const _milo = PetProfile(
  id: 'milo',
  name: 'Milo',
  species: 'dog',
  breed: 'Poodle',
  gender: 'unknown',
  healthStatus: 'healthy',
);

class _SessionStore extends AuthSessionStore {
  _SessionStore(this.session) : super(const FlutterSecureStorage());

  AuthSession? session;

  @override
  Future<AuthSession?> read() async => session;

  @override
  Future<void> save(AuthSession session) async => this.session = session;

  @override
  Future<void> clear() async => session = null;
}

class _AuthApi extends AuthApi {
  _AuthApi() : super(Dio());

  @override
  Future<AuthSession> refresh({required String refreshToken}) async =>
      _session();
}

AuthSession _session() => const AuthSession(
  user: AuthUser(
    id: 'user',
    email: 'user@pawmate.test',
    authProvider: 'email',
    emailVerified: true,
  ),
  accessToken: 'access',
  refreshToken: 'refresh',
  accessTokenExpiresAt: '2099-01-01T00:00:00Z',
  refreshTokenExpiresAt: '2099-02-01T00:00:00Z',
);
