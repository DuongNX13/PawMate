import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/core/network/app_dio.dart';

// Render's free plan sleeps after inactivity; the first request can wait
// 17-50+ seconds while the instance boots. The client must outlast that.
void main() {
  test('app dio waits long enough for a sleeping backend to boot', () {
    final options = createAppDio().options;

    expect(options.connectTimeout, greaterThanOrEqualTo(appColdStartTimeout));
    expect(options.receiveTimeout, greaterThanOrEqualTo(appColdStartTimeout));
    expect(options.sendTimeout, greaterThanOrEqualTo(appColdStartTimeout));
    expect(appColdStartTimeout, greaterThanOrEqualTo(const Duration(seconds: 60)));
  });

  test('warm-up pings health once', () async {
    final adapter = _RecordingAdapter();
    final dio = Dio(BaseOptions(baseUrl: 'https://api.test'))
      ..httpClientAdapter = adapter;

    await warmUpBackend(dio);

    expect(adapter.paths, ['/health']);
  });

  test('warm-up never throws when the backend is unreachable', () async {
    final dio = Dio(BaseOptions(baseUrl: 'https://api.test'))
      ..httpClientAdapter = _RecordingAdapter(fail: true);

    await expectLater(warmUpBackend(dio), completes);
  });
}

class _RecordingAdapter implements HttpClientAdapter {
  _RecordingAdapter({this.fail = false});

  final bool fail;
  final paths = <String>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    paths.add(options.path);
    if (fail) {
      throw DioException.connectionError(
        requestOptions: options,
        reason: 'offline',
      );
    }
    return ResponseBody.fromString('{"status":"ok"}', 200, headers: {
      Headers.contentTypeHeader: [Headers.jsonContentType],
    });
  }

  @override
  void close({bool force = false}) {}
}
