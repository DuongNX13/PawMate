import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/data/auth_session_store.dart';
import 'package:pawmate_mobile/features/auth/data/authenticated_dio.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(
    () => SharedPreferences.setMockInitialValues({'hasActiveSession': true}),
  );

  test('BUG-001 opening a case tells the server who is looking', () async {
    final (dio, headers) = _recordingDio();
    final api = RescueApi(dio, readToken: () async => 'token-1');

    await expectLater(api.getCase('case-1'), throwsA(anything));

    expect(headers.single['Authorization'], 'Bearer token-1');
  });

  test('BUG-001 the app sends the saved session', () async {
    final (dio, headers) = _recordingDio();
    final container = ProviderContainer(
      overrides: [
        authSessionStoreProvider.overrideWithValue(_SavedSession()),
        authApiProvider.overrideWithValue(_RefreshApi()),
        authenticatedDioProvider.overrideWithValue(dio),
      ],
    );
    addTearDown(container.dispose);

    await expectLater(
      container.read(rescueApiProvider).getCase('case-1'),
      throwsA(anything),
    );

    expect(headers.single['Authorization'], 'Bearer access');
  });

  test('BUG-001 a guest still opens a case', () async {
    final (dio, headers) = _recordingDio();
    final api = RescueApi(dio, readToken: () async => null);

    await expectLater(api.getCase('case-1'), throwsA(anything));

    expect(headers.single.containsKey('Authorization'), isFalse);
  });

  test('BUG-001 an unreachable session shows a connection error', () async {
    final (dio, headers) = _recordingDio();
    final api = RescueApi(
      dio,
      readToken: () async =>
          throw const AuthSessionUnavailableException(_session),
    );

    await expectLater(
      api.getCase('case-1'),
      throwsA(
        isA<RescueApiException>().having(
          (error) => error.message,
          'message',
          'Không thể kết nối tới máy chủ cứu hộ.',
        ),
      ),
    );
    expect(headers, isEmpty);
  });
}

const _session = AuthSession(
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

class _RefreshApi extends AuthApi {
  _RefreshApi() : super(Dio());

  @override
  Future<AuthSession> refresh({required String refreshToken}) async => _session;
}

class _SavedSession extends AuthSessionStore {
  _SavedSession() : super(const FlutterSecureStorage());

  @override
  Future<AuthSession?> read() async => _session;

  @override
  Future<void> save(AuthSession session) async {}
}

(Dio, List<Map<String, dynamic>>) _recordingDio() {
  final headers = <Map<String, dynamic>>[];
  final dio = Dio()
    ..interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          headers.add({...options.headers});
          handler.resolve(
            Response<dynamic>(requestOptions: options, data: const {}),
          );
        },
      ),
    );
  return (dio, headers);
}
