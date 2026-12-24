import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';

void main() {
  test('RegisterResponse parses the server verification window', () {
    final response = RegisterResponse.fromJson({
      'userId': 'user-1',
      'message': 'Check your email',
      'verificationStatus': 'pending',
      'verificationExpiresAt': '2026-07-14T11:05:00.000Z',
      'resendAvailableAt': '2026-07-14T11:01:00.000Z',
    });

    expect(response.userId, 'user-1');
    expect(response.requiresVerification, isTrue);
    expect(
      response.verificationExpiresAt?.toUtc(),
      DateTime.utc(2026, 7, 14, 11, 5),
    );
    expect(
      response.resendAvailableAt?.toUtc(),
      DateTime.utc(2026, 7, 14, 11, 1),
    );
  });

  test('RegisterResponse recognizes an already verified account', () {
    final response = RegisterResponse.fromJson({
      'userId': 'user-2',
      'message': 'You can log in now',
      'verificationStatus': 'verified',
    });

    expect(response.requiresVerification, isFalse);
    expect(response.verificationExpiresAt, isNull);
    expect(response.resendAvailableAt, isNull);
  });

  test('ResendVerificationResponse parses a fresh verification window', () {
    final response = ResendVerificationResponse.fromJson({
      'message': 'Verification email resent',
      'verificationStatus': 'pending',
      'verificationExpiresAt': '2026-07-14T12:05:00.000Z',
      'resendAvailableAt': '2026-07-14T12:01:00.000Z',
    });

    expect(response.verificationStatus, 'pending');
    expect(
      response.verificationExpiresAt?.difference(response.resendAvailableAt!),
      const Duration(minutes: 4),
    );
  });
  test('PasswordResetRequestResponse parses the resend window', () {
    final response = PasswordResetRequestResponse.fromJson({
      'message':
          'Neu email co tai khoan PawMate, ma dat lai mat khau da duoc gui.',
      'resendAvailableAt': '2026-12-02T08:01:00.000Z',
    });

    expect(response.message, startsWith('Neu email co tai khoan'));
    expect(
      response.resendAvailableAt?.toUtc(),
      DateTime.utc(2026, 12, 2, 8, 1),
    );
  });

  test('requestPasswordReset posts the email to forgot-password', () async {
    final recorder = _RequestRecorder(
      responseBody: {'message': 'ok', 'resendAvailableAt': null},
    );
    final api = AuthApi(recorder.dio);

    final response = await api.requestPasswordReset(
      email: 'owner@pawmate.test',
    );

    expect(recorder.path, '/auth/forgot-password');
    expect(recorder.body, {'email': 'owner@pawmate.test'});
    expect(response.resendAvailableAt, isNull);
  });

  test('resetPassword posts email, code and new password', () async {
    final recorder = _RequestRecorder(responseBody: {'message': 'ok'});
    final api = AuthApi(recorder.dio);

    await api.resetPassword(
      email: 'owner@pawmate.test',
      token: '123456',
      password: 'NewPass123',
    );

    expect(recorder.path, '/auth/reset-password');
    expect(recorder.body, {
      'email': 'owner@pawmate.test',
      'token': '123456',
      'password': 'NewPass123',
    });
  });

  test('account deletion posts the email, then the email and code', () async {
    final recorder = _RequestRecorder(responseBody: {'message': 'ok'});
    final api = AuthApi(recorder.dio);

    await api.requestAccountDeletionCode(email: 'owner@pawmate.test');
    expect(recorder.path, '/account/deletion/code');
    expect(recorder.body, {'email': 'owner@pawmate.test'});

    await api.confirmAccountDeletion(
      email: 'owner@pawmate.test',
      token: '12345678',
    );
    expect(recorder.path, '/account/deletion/confirm');
    expect(recorder.body, {'email': 'owner@pawmate.test', 'token': '12345678'});
  });

  test('register sends the accepted terms version', () async {
    final recorder = _RequestRecorder(responseBody: {'userId': 'user-1'});

    await AuthApi(recorder.dio).register(
      email: 'owner@pawmate.test',
      password: 'NewPass123',
      phone: '0901234567',
      termsVersion: '2026-12-23',
    );

    expect(recorder.body, containsPair('termsVersion', '2026-12-23'));
  });

  test('acceptTerms posts the version with the access token', () async {
    final recorder = _RequestRecorder(responseBody: {});

    await AuthApi(
      recorder.dio,
    ).acceptTerms(accessToken: 'token-1', version: '2026-12-23');

    expect(recorder.path, '/me/terms');
    expect(recorder.body, {'version': '2026-12-23'});
    expect(recorder.authorization, 'Bearer token-1');
  });

  test('the stored session keeps a pending terms version', () {
    final user = AuthUser.fromJson({
      'id': 'user-1',
      'pendingTermsVersion': '2026-12-23',
    });

    expect(AuthUser.fromJson(user.toJson()).pendingTermsVersion, '2026-12-23');
    expect(user.withTermsAccepted().pendingTermsVersion, isNull);
    expect(user.withTermsAccepted().id, 'user-1');
  });

  test('resetPassword surfaces the server error code', () async {
    final recorder = _RequestRecorder(
      statusCode: 400,
      responseBody: {
        'success': false,
        'error': {
          'code': 'AUTH_015',
          'message': 'Ma dat lai khong dung.',
          'field': 'token',
        },
      },
    );
    final api = AuthApi(recorder.dio);

    await expectLater(
      api.resetPassword(
        email: 'owner@pawmate.test',
        token: '000000',
        password: 'NewPass123',
      ),
      throwsA(
        isA<AuthApiException>()
            .having((error) => error.code, 'code', 'AUTH_015')
            .having((error) => error.statusCode, 'statusCode', 400),
      ),
    );
  });
}

class _RequestRecorder {
  _RequestRecorder({required this.responseBody, this.statusCode = 200}) {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          path = options.path;
          body = options.data;
          authorization = options.headers['Authorization'];
          final response = Response<dynamic>(
            requestOptions: options,
            statusCode: statusCode,
            data: responseBody,
          );
          if (statusCode >= 400) {
            handler.reject(
              DioException(
                requestOptions: options,
                response: response,
                type: DioExceptionType.badResponse,
              ),
            );
            return;
          }
          handler.resolve(response);
        },
      ),
    );
  }

  final Map<String, dynamic> responseBody;
  final int statusCode;
  final Dio dio = Dio();
  String? path;
  Object? body;
  Object? authorization;
}
