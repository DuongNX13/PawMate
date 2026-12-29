// BUG-057 and BUG-068: the vet list on small phones and with large text.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final state in VetListState.values) {
      testWidgets('every text can be read, ${state.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpVetList(tester, screen, state: state);

        await expectAllTextReadable(tester, shows: vetListShows[state]!);
      });
    }
  }

  // Pins and roads are drawn under the label once it leaves its corner, so it
  // needs a plain background of its own.
  for (final screen in smallScreens) {
    testWidgets('the map label has its own background, ${screen.label}', (
      tester,
    ) async {
      await pumpVetList(tester, screen);
      final label = find.text('Xem trên bản đồ');

      expect(tester.widget<Text>(label).style?.color, AppColors.primary700);
      expect(
        find.ancestor(of: label, matching: find.byKey(const Key('map-label'))),
        findsOneWidget,
      );
    });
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
      // Under the explanation, it starts where the explanation starts.
      expect(
        tester.getTopLeft(find.text('CÀI ĐẶT')).dx,
        moreOrLessEquals(
          tester
              .getTopLeft(
                find.text('Bật định vị trên bản đồ để xem khoảng cách.'),
              )
              .dx,
          epsilon: 1,
        ),
      );
    });
  }

  // The break points added for wrapping must not change what is read aloud.
  // Only an address too wide for a line gets them.
  for (final screen in smallScreens) {
    testWidgets('clinic names are spoken as written, ${screen.label}', (
      tester,
    ) async {
      await pumpVetList(tester, screen, clinicName: wideAddressClinicName);

      final withBreaks = find.byWidgetPredicate(
        (widget) =>
            widget is Text && (widget.data?.contains('\u200B') ?? false),
      );
      // The cards are below the map preview, so the list has to move to them.
      final position = mainScrollPosition(tester)!;
      while (withBreaks.evaluate().isEmpty &&
          position.pixels < position.maxScrollExtent) {
        position.jumpTo(position.pixels + 200);
        await tester.pump();
      }

      final broken = tester.widgetList<Text>(withBreaks);
      expect(
        broken.map((text) => text.data!.replaceAll('\u200B', '')),
        contains(wideAddressClinicName),
      );
      for (final text in broken) {
        expect(text.semanticsLabel, text.data!.replaceAll('\u200B', ''));
      }
    });
  }

  for (final screen in largeTextNarrowScreens) {
    for (final state in VetListState.values) {
      testWidgets('large text stays readable, ${state.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpVetList(tester, screen, state: state);

        await expectAllTextReadable(
          tester,
          shows: vetListShows[state]!,
          known: {
            // Still open at 320 with 200% text, as before this change.
            if (screen.width == 320) ...{'PawMate', longClinicName},
          },
        );
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpVetList(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }

  for (final screen in [...smallScreens, ...largeTextNarrowScreens]) {
    testWidgets('a one-word clinic name is not split, ${screen.label}', (
      tester,
    ) async {
      await pumpVetList(tester, screen, clinicName: oneWordClinicName);

      // With 200% text it is 531 wide, more than the whole card.
      if (screen.textScale == 2) {
        await expectOnlyIssues(
          tester,
          [
            'brokenWord: "$oneWordClinicName" ($oneWordClinicName)',
            // Still open at 320 with 200% text, as before this change.
            if (screen.width == 320) ...[
              'brokenWord: "Bệnh viện thú cưng Longkhanhpets\u200B.com" '
                  '(Longkhanhpets)',
              'overlap: "PawMate" (with an icon)',
            ],
          ],
          word: oneWordClinicName,
          room: screen.width - 58,
        );
        return;
      }
      await expectAllTextReadable(tester, shows: [oneWordClinicName]);
    });
  }
}
