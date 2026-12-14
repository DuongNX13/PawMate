import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/core/network/app_dio.dart';

void main() {
  test('waits for a sleeping server but fails fast without a connection', () {
    final container = ProviderContainer();
    addTearDown(container.dispose);

    final options = container.read(dioProvider).options;

    // The free Render instance needs up to about 50 seconds to wake up.
    expect(options.receiveTimeout, greaterThan(const Duration(seconds: 50)));
    expect(options.connectTimeout, const Duration(seconds: 10));
  });
}
