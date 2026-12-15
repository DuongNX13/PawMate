// Day 129 RC contract: the release config may only carry the four approved
// keys, must target an https non-local API, and keeps Rescue off by default.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

const _approvedKeys = {
  'PAWMATE_API_BASE_URL',
  'PAWMATE_FEATURE_PROFILE',
  'PAWMATE_RESCUE_BROWSE_ENABLED',
  'PAWMATE_RESCUE_CREATE_ENABLED',
};

void main() {
  final config =
      jsonDecode(File('config/day129-rc.json').readAsStringSync())
          as Map<String, dynamic>;

  test('Day129 RC config has exactly the approved keys', () {
    expect(config.keys.toSet(), _approvedKeys);
    expect(
      config.keys.where((k) => RegExp('QA|PASSWORD|TOKEN|SECRET').hasMatch(k)),
      isEmpty,
    );
  });

  test('Day129 RC config targets an https non-local API', () {
    final uri = Uri.parse(config['PAWMATE_API_BASE_URL'] as String);
    expect(uri.scheme, 'https');
    expect(uri.host, isNot(anyOf('localhost', '127.0.0.1', '10.0.2.2')));
    expect(uri.host, isNot(startsWith('192.168.')));
  });

  test('Day129 RC config keeps Rescue off and names its profile', () {
    expect(config['PAWMATE_RESCUE_BROWSE_ENABLED'], 'false');
    expect(config['PAWMATE_RESCUE_CREATE_ENABLED'], 'false');
    expect(config['PAWMATE_FEATURE_PROFILE'], 'day129-android-rc');
  });

  test('Day129 RC version is above the Day 78 RC', () {
    final pubspec = File('pubspec.yaml').readAsStringSync();
    expect(RegExp(r'^version: 1\.0\.1\+2$', multiLine: true).hasMatch(pubspec),
        isTrue);
  });
}
