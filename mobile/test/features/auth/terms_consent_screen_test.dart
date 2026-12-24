import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/core/widgets/pawmate_button.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/data/auth_session_store.dart';
import 'package:pawmate_mobile/features/auth/presentation/terms_consent_screen.dart';

import '../../test_support/ui_test_helpers.dart';

const _version = '2027-01-15';

void main() {
  testWidgets('cannot continue before ticking the box', (tester) async {
    await _pumpScreen(tester);

    expect(_acceptButton(tester).onPressed, isNull);
    expect(find.text('Điều khoản sử dụng'), findsOneWidget);
    expect(find.text('Chính sách bảo mật'), findsOneWidget);
  });

  testWidgets('sends the version the server asked for, then continues', (
    tester,
  ) async {
    final harness = await _pumpScreen(tester);
    await _acceptTerms(tester);

    expect(harness.api.accepted, [('owner-token', _version)]);
    expect(harness.coordinator.termsAcceptedCalls, 1);
    expect(find.text('Target: /vets/list'), findsOneWidget);
  });

  testWidgets('stays and explains when the server cannot save it', (
    tester,
  ) async {
    final harness = await _pumpScreen(tester, fails: true);
    await _acceptTerms(tester);

    expect(
      find.text('Chưa lưu được lựa chọn của bạn. Hãy thử lại sau ít phút.'),
      findsOneWidget,
    );
    expect(harness.coordinator.termsAcceptedCalls, 0);
  });

  testWidgets('offers to sign out or delete the account instead', (
    tester,
  ) async {
    final harness = await _pumpScreen(tester);
    await _tapKey(tester, 'terms-consent-logout');

    expect(harness.coordinator.logoutCalls, 1);
    expect(find.text('Login target'), findsOneWidget);
  });

  testWidgets('opens account deletion', (tester) async {
    await _pumpScreen(tester);
    await _tapKey(tester, 'terms-consent-delete-account');

    expect(find.text('Delete target'), findsOneWidget);
  });

  testWidgets('fits a small phone with large text', (tester) async {
    await _pumpScreen(tester, size: const Size(320, 640), textScale: 2);
    await tester.ensureVisible(
      find.byKey(const Key('terms-consent-delete-account')),
    );
    expectNoFlutterOverflow(tester);
  });
}

typedef _Harness = ({_FakeAuthApi api, _FakeCoordinator coordinator});

Future<_Harness> _pumpScreen(
  WidgetTester tester, {
  bool fails = false,
  Size size = const Size(390, 844),
  double textScale = 1,
}) async {
  await setTestViewport(tester, size: size);
  final api = _FakeAuthApi(fails: fails);
  final coordinator = _FakeCoordinator(api);
  final router = GoRouter(
    routes: [
      GoRoute(
        path: '/',
        builder: (_, _) => const TermsConsentScreen(returnTo: '/vets/list'),
      ),
      GoRoute(
        path: '/vets/list',
        builder: (_, _) => const Text('Target: /vets/list'),
      ),
      GoRoute(
        path: '/auth/login',
        builder: (_, _) => const Text('Login target'),
      ),
      GoRoute(
        path: '/profile/delete-account',
        builder: (_, _) => const Text('Delete target'),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        authApiProvider.overrideWithValue(api),
        authSessionCoordinatorProvider.overrideWithValue(coordinator),
        authSessionSnapshotProvider.overrideWith((ref) async => _session),
      ],
      child: MaterialApp.router(
        theme: AppTheme.light(),
        builder: testTextScaleBuilder(textScale),
        routerConfig: router,
      ),
    ),
  );
  await tester.pumpAndSettle();
  return (api: api, coordinator: coordinator);
}

const _session = AuthSession(
  user: AuthUser(
    id: 'owner-1',
    email: 'nam@example.com',
    authProvider: 'email',
    emailVerified: true,
    pendingTermsVersion: _version,
  ),
  accessToken: 'owner-token',
  refreshToken: 'refresh-token',
  accessTokenExpiresAt: '2099-07-30T00:00:00Z',
  refreshTokenExpiresAt: '2099-08-30T00:00:00Z',
);

PawMateButton _acceptButton(WidgetTester tester) =>
    tester.widget(find.byKey(const Key('terms-consent-accept')));

Future<void> _tapKey(WidgetTester tester, String key) async {
  final target = find.byKey(Key(key));
  await tester.ensureVisible(target);
  await tester.tap(target);
  await tester.pumpAndSettle();
}

Future<void> _acceptTerms(WidgetTester tester) async {
  await _tapKey(tester, 'terms-consent-checkbox');
  await _tapKey(tester, 'terms-consent-accept');
}

class _FakeAuthApi extends AuthApi {
  _FakeAuthApi({required this.fails}) : super(Dio());

  final bool fails;
  final accepted = <(String, String)>[];

  @override
  Future<void> acceptTerms({
    required String accessToken,
    required String version,
  }) async {
    if (fails) throw const AuthApiException('server text', statusCode: 503);
    accepted.add((accessToken, version));
  }
}

class _FakeCoordinator extends AuthSessionCoordinator {
  _FakeCoordinator(AuthApi api) : super(_UnusedStore(), api);

  int termsAcceptedCalls = 0;
  int logoutCalls = 0;

  @override
  Future<void> markTermsAccepted() async => termsAcceptedCalls += 1;

  @override
  Future<void> logout() async => logoutCalls += 1;
}

class _UnusedStore extends Fake implements AuthSessionStore {}
