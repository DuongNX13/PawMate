import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';

import 'tolerant_golden_comparator.dart';

/// A white [size] x [size] PNG whose first [blackRows] rows are black.
Future<Uint8List> _png({int size = 100, int blackRows = 0}) async {
  final recorder = ui.PictureRecorder();
  final side = size.toDouble();
  ui.Canvas(recorder)
    ..drawColor(const ui.Color(0xFFFFFFFF), ui.BlendMode.src)
    ..drawRect(
      ui.Rect.fromLTWH(0, 0, side, blackRows.toDouble()),
      ui.Paint()..color = const ui.Color(0xFF000000),
    );
  final image = await recorder.endRecording().toImage(size, size);
  final data = await image.toByteData(format: ui.ImageByteFormat.png);
  image.dispose();
  return data!.buffer.asUint8List();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  late Directory directory;
  late TolerantGoldenComparator comparator;
  final golden = Uri.parse('golden.png');

  setUp(() async {
    directory = await Directory.systemTemp.createTemp('golden_tolerance');
    File(
      '${directory.path}${Platform.pathSeparator}golden.png',
    ).writeAsBytesSync(await _png());
    comparator = TolerantGoldenComparator(
      directory.uri.resolve('a_test.dart'),
      tolerance: crossPlatformGoldenTolerance,
    );
  });

  tearDown(() => directory.delete(recursive: true));

  test('accepts a difference within the tolerance', () async {
    expect(await comparator.compare(await _png(blackRows: 7), golden), isTrue);
  });

  test('rejects a difference above the tolerance', () async {
    await expectLater(
      comparator.compare(await _png(blackRows: 9), golden),
      throwsA(isA<FlutterError>()),
    );
  });

  test('rejects a different image size', () async {
    await expectLater(
      comparator.compare(await _png(size: 101), golden),
      throwsA(isA<FlutterError>()),
    );
  });
}
