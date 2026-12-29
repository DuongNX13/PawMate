import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:pawmate_mobile/app/router/app_router.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../test_support/ui_test_helpers.dart';

const _email = 'nam@example.com';
const _newPassword = 'NewPass123';
const _resetDoneMessage = 'Đã đặt lại mật khẩu. Đăng nhập bằng mật khẩu mới.';

void main() {
  testWidgets('a finished reset confirms and fills in the email at login', (
    tester,
  ) async {
    final router = await _pumpLogin(tester);

    await _tapKey(tester, 'login-forgot-password');
    await _enter(tester, 'forgot-password-email-field', _email);
    await _tapKey(tester, 'forgot-password-send-button');
    await _enter(tester, 'forgot-password-code-field', '12345678');
    await _enter(tester, 'forgot-password-new-password-field', _newPassword);
    await _enter(
      tester,
      'forgot-password-confirm-password-field',
      _newPassword,
    );
    await _tapKey(tester, 'forgot-password-submit-button');

    expect(router.routeInformationProvider.value.uri.path, '/auth/login');
    expect(find.text(_resetDoneMessage), findsOneWidget);
    expect(_fieldText(tester, 'login-email-field'), _email);
  });

  testWidgets('going back from the reset screen keeps what was typed', (
    tester,
  ) async {
    final router = await _pumpLogin(tester);

    await _enter(tester, 'login-email-field', _email);
    await _enter(tester, 'login-password-field', 'Typed123');
    await _tapKey(tester, 'login-forgot-password');
    router.pop();
    await tester.pumpAndSettle();

    expect(_fieldText(tester, 'login-email-field'), _email);
    expect(_fieldText(tester, 'login-password-field'), 'Typed123');
    expect(find.text(_resetDoneMessage), findsNothing);
  });
}

Future<GoRouter> _pumpLogin(WidgetTester tester) async {
  SharedPreferences.setMockInitialValues({'hasSeenOnboarding': true});
  await setTestViewport(tester, size: const Size(390, 844));
  final container = ProviderContainer(
    overrides: [
      authApiProvider.overrideWithValue(_FakeAuthApi()),
      authSessionSnapshotProvider.overrideWith((ref) async => null),
    ],
  );
  addTearDown(container.dispose);
  final router = container.read(appRouterProvider);
  addTearDown(router.dispose);
  await tester.pumpWidget(
    UncontrolledProviderScope(
      container: container,
      child: MaterialApp.router(theme: AppTheme.light(), routerConfig: router),
    ),
  );
  await tester.pumpAndSettle();
  expect(router.routeInformationProvider.value.uri.path, '/auth/login');
  return router;
}

Finder _field(String key) => find.descendant(
  of: find.byKey(Key(key)),
  matching: find.byType(TextFormField),
);

String? _fieldText(WidgetTester tester, String key) =>
    tester.widget<TextFormField>(_field(key)).controller?.text;

Future<void> _enter(WidgetTester tester, String key, String text) async {
  await tester.ensureVisible(_field(key));
  await tester.enterText(_field(key), text);
}

Future<void> _tapKey(WidgetTester tester, String key) async {
  final target = find.byKey(Key(key));
  await tester.ensureVisible(target);
  await tester.tap(target);
  await tester.pumpAndSettle();
}

class _FakeAuthApi extends AuthApi {
  _FakeAuthApi() : super(Dio());

  @override
  Future<PasswordResetRequestResponse> requestPasswordReset({
    required String email,
  }) async => PasswordResetRequestResponse(
    message: 'server message',
    resendAvailableAt: DateTime.now().add(const Duration(seconds: 60)),
  );

  @override
  Future<void> resetPassword({
    required String email,
    required String token,
    required String password,
  }) async {}
}
