import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/application/auth_session_coordinator.dart';
import '../../auth/data/authenticated_dio.dart';
import '../domain/safety_models.dart';

abstract interface class SafetySource {
  Future<void> report(
    SafetyTarget target, {
    required ReportReason reason,
    String note = '',
  });

  /// Blocks the author of [target], or the other person in a chat.
  Future<void> block(SafetyTarget target);

  Future<void> unblock(String userId);

  Future<List<BlockedPerson>> listBlocks();
}

final safetySourceProvider = Provider<SafetySource>((ref) {
  final sessions = ref.watch(authSessionCoordinatorProvider);
  return SafetyApi(
    ref.watch(authenticatedDioProvider),
    readToken: () async => (await sessions.readValidSession())?.accessToken,
  );
});

final blockedPeopleProvider = FutureProvider.autoDispose<List<BlockedPerson>>(
  (ref) => ref.watch(safetySourceProvider).listBlocks(),
  retry: (_, _) => null,
);

class SafetyException implements Exception {
  const SafetyException(this.message);

  final String message;

  @override
  String toString() => message;
}

class SafetyApi implements SafetySource {
  SafetyApi(this._dio, {required Future<String?> Function() readToken})
    : _readToken = readToken;

  final Dio _dio;
  final Future<String?> Function() _readToken;

  @override
  Future<void> report(
    SafetyTarget target, {
    required ReportReason reason,
    String note = '',
  }) {
    final trimmedNote = note.trim();
    return _send(
      'POST',
      '/reports',
      data: {
        ...target.toJson(),
        'reason': reason.wireValue,
        if (trimmedNote.isNotEmpty) 'note': trimmedNote,
      },
    );
  }

  @override
  Future<void> block(SafetyTarget target) =>
      _send('POST', '/me/blocks', data: target.toJson());

  @override
  Future<void> unblock(String userId) =>
      _send('DELETE', '/me/blocks/${Uri.encodeComponent(userId)}');

  @override
  Future<List<BlockedPerson>> listBlocks() async {
    final response = await _send('GET', '/me/blocks');
    try {
      final items = (response.data as Map)['data'] as List;
      return [
        for (final item in items)
          BlockedPerson.fromJson(Map<String, dynamic>.from(item as Map)),
      ];
    } on Object {
      throw const SafetyException('Chưa thực hiện được. Hãy thử lại.');
    }
  }

  Future<Response<dynamic>> _send(
    String method,
    String path, {
    Object? data,
  }) async {
    final String? token;
    try {
      token = await _readToken();
    } on AuthSessionUnavailableException {
      throw const SafetyException('Không có kết nối. Hãy thử lại.');
    }
    if (token == null) {
      throw const SafetyException('Bạn cần đăng nhập lại.');
    }
    try {
      return await _dio.request<dynamic>(
        path,
        data: data,
        options: Options(
          method: method,
          headers: {
            'Authorization': 'Bearer $token',
            'Cache-Control': 'no-store',
          },
          extra: const {'pawmate.cache': 'disabled'},
        ),
      );
    } on DioException catch (error) {
      throw SafetyException(_describe(error));
    }
  }

  static String _describe(DioException error) {
    return switch (error.response?.statusCode) {
      null => 'Không có kết nối. Hãy thử lại.',
      401 => 'Bạn cần đăng nhập lại.',
      404 => 'Nội dung này không còn nữa.',
      409 => 'Đây là nội dung của bạn.',
      429 => 'Bạn đã thử quá nhiều lần. Hãy thử lại sau.',
      _ => 'Chưa thực hiện được. Hãy thử lại.',
    };
  }
}
