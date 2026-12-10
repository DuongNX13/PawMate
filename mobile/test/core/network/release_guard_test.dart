import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/core/network/release_guard.dart';

void main() {
  group('Day 144 release API base URL guard', () {
    String resolve(String override, {bool release = true}) => resolveApiBaseUrl(
      override: override,
      isRelease: release,
      isWeb: false,
      platform: TargetPlatform.android,
    );

    test('release accepts a public HTTPS endpoint', () {
      expect(
        resolve('https://pawmate-api-yteu.onrender.com'),
        'https://pawmate-api-yteu.onrender.com',
      );
    });

    for (final bad in [
      '',
      'http://pawmate-api-yteu.onrender.com',
      'https://localhost:3000',
      'https://127.0.0.1:3000',
      'https://10.0.2.2:3000',
      'not a url',
    ]) {
      test('release rejects "$bad"', () {
        expect(() => resolve(bad), throwsStateError);
      });
    }

    test('debug keeps the local emulator fallback', () {
      expect(resolve('', release: false), 'http://10.0.2.2:3000');
    });
  });
}
