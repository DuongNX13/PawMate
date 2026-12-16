import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';

/// Goldens are authored on Windows. Other hosts rasterize text and edges
/// differently: on the Linux CI runner unchanged screens differ by up to 7.07%
/// of pixels.
const crossPlatformGoldenTolerance = 0.08;

/// Accepts rasterization noise but still fails on a different image size, a
/// missing golden, or a larger visual change.
class TolerantGoldenComparator extends LocalFileComparator {
  TolerantGoldenComparator(super.testFile, {required this.tolerance});

  final double tolerance;

  @override
  Future<bool> compare(Uint8List imageBytes, Uri golden) async {
    final result = await GoldenFileComparator.compareLists(
      imageBytes,
      await getGoldenBytes(golden),
    );
    if (result.passed || result.diffPercent <= tolerance) {
      result.dispose();
      return true;
    }
    final error = await generateFailureOutput(result, golden, basedir);
    result.dispose();
    throw FlutterError(error);
  }
}
