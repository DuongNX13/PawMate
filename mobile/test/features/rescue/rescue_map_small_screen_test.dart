// BUG-057: the rescue map on small phones and with large text.
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final view in RescueMapView.values) {
      testWidgets('every text can be read, ${view.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpRescueMap(tester, screen, view: view);

        await expectAllTextReadable(tester);
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpRescueMap(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }
}
