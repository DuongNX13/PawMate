import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/presentation/forgot_password_screen.dart';

import '../../test_support/ui_test_helpers.dart';

const _email = 'nam@example.com';
const _sentMessage =
    'Nếu email này có tài khoản PawMate, mã đặt lại đã được gửi.';

void main() {
  testWidgets('prefills the email and shows the code step after sending', (
    tester,
  ) async {
    final api = _FakeAuthApi();
    await _pumpScreen(tester, api);

    expect(_fieldText(tester, 'forgot-password-email-field'), _email);
    await _sendCode(tester);

    expect(api.requestedEmails, [_email]);
    expect(find.text(_sentMessage), findsOneWidget);
    expect(find.byKey(const Key('forgot-password-code-field')), findsOneWidget);
    final resend = tester.widget<TextButton>(
      find.byKey(const Key('forgot-password-resend')),
    );
    expect(resend.onPressed, isNull);
  });

  testWidgets('sends only the digits of the code with the new password', (
    tester,
  ) async {
    final api = _FakeAuthApi();
    await _pumpScreen(tester, api);
    await _sendCode(tester);

    await _fillResetForm(tester, code: ' 1234 5678 ');
    await _submitReset(tester);

    expect(api.resetCalls, [
      {'email': _email, 'token': '12345678', 'password': 'NewPass123'},
    ]);
    expect(find.text('Login target: $_email reset=1'), findsOneWidget);
  });

  testWidgets('does not call the server when the passwords differ', (
    tester,
  ) async {
    final api = _FakeAuthApi();
    await _pumpScreen(tester, api);
    await _sendCode(tester);

    await _fillResetForm(tester, confirm: 'Other1234');
    await _submitReset(tester);

    expect(api.resetCalls, isEmpty);
    expect(find.text('Mật khẩu xác nhận không khớp'), findsOneWidget);
  });

  testWidgets('explains an expired code', (tester) async {
    final api = _FakeAuthApi(resetErrorCode: 'AUTH_017');
    await _pumpScreen(tester, api);
    await _sendCode(tester);

    await _fillResetForm(tester);
    await _submitReset(tester);

    expect(
      find.text('Mã sai hoặc đã hết hạn. Kiểm tra lại, hoặc bấm Gửi lại mã.'),
      findsOneWidget,
    );
  });

  testWidgets('explains a wrong code', (tester) async {
    final api = _FakeAuthApi(resetErrorCode: 'AUTH_015');
    await _pumpScreen(tester, api);
    await _sendCode(tester);

    await _fillResetForm(tester);
    await _submitReset(tester);

    expect(
      find.text('Mã không đúng. Kiểm tra lại email mới nhất.'),
      findsOneWidget,
    );
  });

  testWidgets('fits a small phone at 200% text', (tester) async {
    await _pumpScreen(
      tester,
      _FakeAuthApi(),
      size: const Size(320, 568),
      textScale: 2,
    );
    expectNoFlutterOverflow(tester);
    await _sendCode(tester);
    expectNoFlutterOverflow(tester);
  });
}

Future<void> _pumpScreen(
  WidgetTester tester,
  AuthApi api, {
  Size size = const Size(390, 844),
  double textScale = 1,
}) async {
  await setTestViewport(tester, size: size);
  final router = GoRouter(
    initialLocation: '/auth/forgot-password?email=$_email',
    routes: [
      GoRoute(
        path: '/auth/forgot-password',
        builder: (context, state) => ForgotPasswordScreen(
          initialEmail: state.uri.queryParameters['email'],
        ),
      ),
      GoRoute(
        path: '/auth/login',
        builder: (context, state) => Scaffold(
          body: Text(
            'Login target: ${state.uri.queryParameters['email']} '
            'reset=${state.uri.queryParameters['reset']}',
          ),
        ),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [authApiProvider.overrideWithValue(api)],
      child: MaterialApp.router(
        theme: AppTheme.light(),
        builder: testTextScaleBuilder(textScale),
        routerConfig: router,
      ),
    ),
  );
  await tester.pumpAndSettle();
}

String? _fieldText(WidgetTester tester, String key) => tester
    .widget<TextFormField>(
      find.descendant(
        of: find.byKey(Key(key)),
        matching: find.byType(TextFormField),
      ),
    )
    .controller
    ?.text;

Future<void> _enter(WidgetTester tester, String key, String text) async {
  final field = find.descendant(
    of: find.byKey(Key(key)),
    matching: find.byType(TextFormField),
  );
  await tester.ensureVisible(field);
  await tester.enterText(field, text);
}

Future<void> _tapKey(WidgetTester tester, String key) async {
  final target = find.byKey(Key(key));
  await tester.ensureVisible(target);
  await tester.tap(target);
  await tester.pumpAndSettle();
}

Future<void> _sendCode(WidgetTester tester) =>
    _tapKey(tester, 'forgot-password-send-button');

Future<void> _submitReset(WidgetTester tester) =>
    _tapKey(tester, 'forgot-password-submit-button');

Future<void> _fillResetForm(
  WidgetTester tester, {
  String code = '12345678',
  String confirm = 'NewPass123',
}) async {
  await _enter(tester, 'forgot-password-code-field', code);
  await _enter(tester, 'forgot-password-new-password-field', 'NewPass123');
  await _enter(tester, 'forgot-password-confirm-password-field', confirm);
}

class _FakeAuthApi extends AuthApi {
  _FakeAuthApi({this.resetErrorCode}) : super(Dio());

  final String? resetErrorCode;
  final requestedEmails = <String>[];
  final resetCalls = <Map<String, String>>[];

  @override
  Future<PasswordResetRequestResponse> requestPasswordReset({
    required String email,
  }) async {
    requestedEmails.add(email);
    return PasswordResetRequestResponse(
      message: 'server message',
      resendAvailableAt: DateTime.now().add(const Duration(seconds: 60)),
    );
  }

  @override
  Future<void> resetPassword({
    required String email,
    required String token,
    required String password,
  }) async {
    if (resetErrorCode != null) {
      throw AuthApiException('server text', code: resetErrorCode);
    }
    resetCalls.add({'email': email, 'token': token, 'password': password});
  }
}
