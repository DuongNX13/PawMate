import 'package:flutter/foundation.dart';

const _loopbackHosts = {'localhost', '127.0.0.1', '10.0.2.2', '0.0.0.0', '::1'};

/// Release builds must talk to a public HTTPS API; a missing or local
/// `PAWMATE_API_BASE_URL` fails at startup instead of silently using HTTP.
/// Kept apart from [debugApiBaseUrl] so `kReleaseMode` branches let the AOT
/// compiler drop the local fallback hosts from release binaries.
String releaseApiBaseUrl(String override) {
  final value = override.trim();
  _requirePublicHttps(value);
  return value;
}

String debugApiBaseUrl({
  required String override,
  required bool isWeb,
  required TargetPlatform platform,
}) {
  final value = override.trim();
  if (value.isNotEmpty) return value;
  return _debugFallback(isWeb: isWeb, platform: platform);
}

void _requirePublicHttps(String value) {
  final uri = Uri.tryParse(value);
  final valid =
      uri != null &&
      uri.scheme == 'https' &&
      uri.host.isNotEmpty &&
      !_loopbackHosts.contains(uri.host.toLowerCase());
  if (!valid) {
    throw StateError(
      'Release build requires a public HTTPS PAWMATE_API_BASE_URL.',
    );
  }
}

String _debugFallback({required bool isWeb, required TargetPlatform platform}) {
  if (isWeb) return 'http://localhost:3000';
  switch (platform) {
    case TargetPlatform.android:
      return 'http://10.0.2.2:3000';
    case TargetPlatform.iOS:
    case TargetPlatform.macOS:
    case TargetPlatform.windows:
    case TargetPlatform.linux:
      return 'http://127.0.0.1:3000';
    case TargetPlatform.fuchsia:
      return 'http://localhost:3000';
  }
}
