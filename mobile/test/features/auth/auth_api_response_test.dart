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
}
