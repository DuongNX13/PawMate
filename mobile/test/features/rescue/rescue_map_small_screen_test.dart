// BUG-057: the rescue map on small phones and with large text.
import 'package:flutter/material.dart';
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

  for (final screen in smallScreens) {
    for (final view in [RescueMapView.loaded, RescueMapView.noLocation]) {
      testWidgets(
        'map buttons stay clear of the sheet, ${view.name}, ${screen.label}',
        (tester) async {
          await pumpRescueMap(tester, screen, view: view);
          final sheet = tester.getRect(
            find.byKey(const Key('rescue-map-sheet')),
          );

          for (final key in const [
            Key('rescue-map-current-location-button'),
            Key('rescue-map-layers-button'),
            Key('rescue-map-location-retry'),
          ]) {
            final button = find.byKey(key);
            if (button.evaluate().isEmpty) continue;
            expectTouchTarget(tester, button);
            expect(
              tester.getRect(button).overlaps(sheet),
              isFalse,
              reason: '$key is under the sheet',
            );
          }
        },
      );
    }

    testWidgets('the map can be dragged beside the buttons, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueMap(tester, screen);
      final layers = tester.getRect(
        find.byKey(const Key('rescue-map-layers-button')),
      );

      final hit = tester.hitTestOnBinding(Offset(60, layers.center.dy));

      expect(
        hit.path.map((entry) => entry.target),
        contains(
          tester.renderObject(find.byKey(const Key('rescue-map-stand-in'))),
        ),
      );
    });
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpRescueMap(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }
}
