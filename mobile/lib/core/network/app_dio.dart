import 'package:flutter/foundation.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'release_guard.dart';

// The free Render instance sleeps when idle and can take about 50 seconds to
// answer the first request; its edge accepts the connection right away.
const _connectTimeout = Duration(seconds: 10);
const _coldStartReceiveTimeout = Duration(seconds: 60);

final dioProvider = Provider<Dio>((ref) {
  return Dio(
    BaseOptions(
      baseUrl: _resolveBaseUrl(),
      connectTimeout: _connectTimeout,
      receiveTimeout: _coldStartReceiveTimeout,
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
