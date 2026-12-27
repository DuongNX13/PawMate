// BUG-057 and BUG-068: the vet list on small phones and with large text.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final state in VetListState.values) {
      testWidgets('every text can be read, ${state.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpVetList(tester, screen, state: state);

        await expectAllTextReadable(tester);
      });
    }
  }

  // The floating button must not sit on the settings button when the screen
  // opens, even though scrolling would free it.
  for (final screen in smallScreens.where((screen) => screen.width == 320)) {
    testWidgets('settings is clear of the map button, ${screen.label}', (
      tester,
    ) async {
      await pumpVetList(tester, screen);
      final settings = find.byKey(const Key('vet-list-enable-location'));

      final button = tester.getRect(settings);
      final floating = tester.getRect(find.byType(FloatingActionButton));

      expect(button.overlaps(floating), isFalse);
      expectTouchTarget(tester, settings);
    });
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpVetList(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }
}
