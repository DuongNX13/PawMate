import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'test_support/tolerant_golden_comparator.dart';

Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  final comparator = goldenFileComparator;
  if (!Platform.isWindows && comparator is LocalFileComparator) {
    goldenFileComparator = TolerantGoldenComparator(
      comparator.basedir.resolve('flutter_test_config.dart'),
      tolerance: crossPlatformGoldenTolerance,
    );
  }
  await testMain();
}
