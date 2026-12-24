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
import 'package:pawmate_mobile/features/profile/presentation/delete_account_screen.dart';

import '../../test_support/ui_test_helpers.dart';

const _email = 'nam@example.com';

void main() {
  testWidgets('lists what is lost before any code is sent', (tester) async {
    final harness = await _pumpScreen(tester);

    expect(find.text('Sẽ bị xóa'), findsOneWidget);
    expect(find.text('Còn lại'), findsOneWidget);
    expect(find.textContaining('không thể hoàn tác'), findsOneWidget);
    expect(find.byKey(const Key('delete-account-code-field')), findsNothing);
    expect(harness.api.codeRequests, isEmpty);
  });

  testWidgets('sends the code to the signed-in email and holds resend', (
    tester,
  ) async {
    final harness = await _pumpScreen(tester);
    await _tapKey(tester, 'delete-account-send-button');

    expect(harness.api.codeRequests, [_email]);
    expect(find.byKey(const Key('delete-account-code-field')), findsOneWidget);
    expect(find.textContaining(_email), findsOneWidget);
    expect(_resend(tester).onPressed, isNull);

    await tester.pump(const Duration(seconds: 61));
    expect(_resend(tester).onPressed, isNotNull);
  });

  testWidgets('does not call the server with an incomplete code', (
    tester,
  ) async {
    final harness = await _pumpScreen(tester);
    await _tapKey(tester, 'delete-account-send-button');
    await _enterCode(tester, '1234');
    await _tapKey(tester, 'delete-account-confirm-button');

    expect(harness.api.confirmCalls, isEmpty);
    expect(find.text('Nhập đủ 8 số trong email'), findsOneWidget);
  });

  testWidgets('deletes, clears the device session and opens login', (
    tester,
  ) async {
    final harness = await _pumpScreen(tester);
    await _tapKey(tester, 'delete-account-send-button');
    await _enterCode(tester, '1234 5678');
    await _tapKey(tester, 'delete-account-confirm-button');

    expect(harness.api.confirmCalls, [
      {'email': _email, 'token': '12345678'},
    ]);
    expect(harness.coordinator.clearCalls, 1);
    expect(find.text('Login target: deleted=1'), findsOneWidget);
  });

  for (final (status, message) in [
    (400, 'Mã sai hoặc đã hết hạn. Kiểm tra lại, hoặc bấm Gửi lại mã.'),
    (429, 'Bạn đã thử quá nhiều lần. Hãy thử lại sau một giờ.'),
    (503, 'Chưa xóa được tài khoản. Hãy thử lại sau ít phút.'),
  ]) {
    testWidgets('keeps the session and explains a $status error', (
      tester,
    ) async {
      final harness = await _pumpScreen(tester, confirmStatus: status);
      await _tapKey(tester, 'delete-account-send-button');
      await _enterCode(tester, '12345678');
      await _tapKey(tester, 'delete-account-confirm-button');

      expect(find.text(message), findsOneWidget);
      // Below the button it would sit under the fold on a phone.
      expect(
        tester.getBottomLeft(find.text(message)).dy,
        lessThan(
          tester
              .getTopLeft(
                find.byKey(const Key('delete-account-confirm-button')),
              )
              .dy,
        ),
      );
      expect(harness.coordinator.clearCalls, 0);
    });
  }

  testWidgets('fits a small phone with large text', (tester) async {
    await _pumpScreen(tester, size: const Size(320, 640), textScale: 2);
    await _tapKey(tester, 'delete-account-send-button');
    await tester.ensureVisible(
      find.byKey(const Key('delete-account-confirm-button')),
    );
    expectNoFlutterOverflow(tester);
  });

  testWidgets('cannot send without a signed-in email', (tester) async {
    await _pumpScreen(tester, email: null);

    final button = tester.widget<PawMateButton>(
      find.byKey(const Key('delete-account-send-button')),
    );
    expect(button.onPressed, isNull);
  });
}

typedef _Harness = ({_FakeAuthApi api, _FakeCoordinator coordinator});

Future<_Harness> _pumpScreen(
  WidgetTester tester, {
  int? confirmStatus,
  String? email = _email,
  Size size = const Size(390, 844),
  double textScale = 1,
}) async {
  await setTestViewport(tester, size: size);
  final api = _FakeAuthApi(confirmStatus: confirmStatus);
  final coordinator = _FakeCoordinator(api);
  final router = GoRouter(
    routes: [
      GoRoute(path: '/', builder: (_, _) => const DeleteAccountScreen()),
      GoRoute(
        path: '/auth/login',
        builder: (_, state) => Text(
          'Login target: deleted=${state.uri.queryParameters['deleted']}',
        ),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        authApiProvider.overrideWithValue(api),
        authSessionCoordinatorProvider.overrideWithValue(coordinator),
        authSessionSnapshotProvider.overrideWith(
          (ref) async => email == null ? null : _session(email),
        ),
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

AuthSession _session(String email) => AuthSession(
  user: AuthUser(
    id: 'owner-1',
    email: email,
    authProvider: 'email',
    emailVerified: true,
  ),
  accessToken: 'owner-token',
  refreshToken: 'refresh-token',
  accessTokenExpiresAt: '2099-07-30T00:00:00Z',
  refreshTokenExpiresAt: '2099-08-30T00:00:00Z',
);

TextButton _resend(WidgetTester tester) =>
    tester.widget(find.byKey(const Key('delete-account-resend')));

Future<void> _tapKey(WidgetTester tester, String key) async {
  final target = find.byKey(Key(key));
  await tester.ensureVisible(target);
  await tester.tap(target);
  await tester.pumpAndSettle();
}

Future<void> _enterCode(WidgetTester tester, String code) async {
  final field = find.descendant(
    of: find.byKey(const Key('delete-account-code-field')),
    matching: find.byType(TextFormField),
  );
  await tester.ensureVisible(field);
  await tester.enterText(field, code);
}

class _FakeAuthApi extends AuthApi {
  _FakeAuthApi({this.confirmStatus}) : super(Dio());

  final int? confirmStatus;
  final codeRequests = <String>[];
  final confirmCalls = <Map<String, String>>[];

  @override
  Future<void> requestAccountDeletionCode({required String email}) async {
    codeRequests.add(email);
  }

  @override
  Future<void> confirmAccountDeletion({
    required String email,
    required String token,
  }) async {
    if (confirmStatus != null) {
      throw AuthApiException('server text', statusCode: confirmStatus);
    }
    confirmCalls.add({'email': email, 'token': token});
  }
}

class _FakeCoordinator extends AuthSessionCoordinator {
  _FakeCoordinator(AuthApi api) : super(_UnusedStore(), api);

  int clearCalls = 0;

  @override
  Future<void> clearSession() async => clearCalls += 1;
}

class _UnusedStore extends Fake implements AuthSessionStore {}
