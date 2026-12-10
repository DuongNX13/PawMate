import 'package:flutter/foundation.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'release_guard.dart';

final dioProvider = Provider<Dio>((ref) {
  return Dio(
    BaseOptions(
      baseUrl: _resolveBaseUrl(),
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      headers: const {'Accept': 'application/json'},
    ),
  );
});

String _resolveBaseUrl() {
  const override = String.fromEnvironment('PAWMATE_API_BASE_URL');
  if (kReleaseMode) return releaseApiBaseUrl(override);
  return debugApiBaseUrl(
    override: override,
    isWeb: kIsWeb,
    platform: defaultTargetPlatform,
  );
}
