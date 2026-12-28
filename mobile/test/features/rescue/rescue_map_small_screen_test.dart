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

        await expectAllTextReadable(tester, shows: rescueMapShows[view]!);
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

  for (final screen in smallScreens.where((screen) => screen.textScale == 1)) {
    testWidgets('a long name gets the card to itself, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueMap(tester, screen);
      final card = find.byKey(
        const ValueKey(
          'rescue-marker-card-11111111-1111-4111-8111-111111111111',
        ),
      );
      Rect inCard(Finder finder) =>
          tester.getRect(find.descendant(of: card, matching: finder).first);

      final name = inCard(find.text(longPetName));
      final status = inCard(find.text('Chưa thấy'));
      final chip = inCard(
        find.ancestor(
          of: find.text('Chưa thấy'),
          matching: find.byType(Container),
        ),
      );
      final photo = inCard(find.byType(ClipRRect));

      expect(status.top, greaterThanOrEqualTo(name.bottom));
      // The pill stays as wide as its word, and the photo level with the name.
      expect(chip.width, lessThan(status.width + 24));
      expect(photo.top, moreOrLessEquals(name.top, epsilon: 4));
    });
  }

  for (final screen in largeTextNarrowScreens) {
    for (final view in RescueMapView.values) {
      testWidgets('large text stays readable, ${view.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpRescueMap(tester, screen, view: view);

        await expectAllTextReadable(tester, shows: rescueMapShows[view]!);
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpRescueMap(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }

  for (final screen in [...smallScreens, ...largeTextNarrowScreens]) {
    testWidgets('a one-word pet name is not split, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueMap(tester, screen, petName: oneWordPetName);

      // 270 wide, and with 200% text on narrower phones the card gives its name
      // a line of 224 at 320 and 264 at 360.
      if (screen.textScale == 2 && screen.width < 390) {
        await expectOnlyIssues(
          tester,
          ['brokenWord: "$oneWordPetName" ($oneWordPetName)'],
          word: oneWordPetName,
          room: screen.width == 320 ? 224 : 264,
        );
        return;
      }
      await expectAllTextReadable(tester, shows: [oneWordPetName]);
    });
  }
}
