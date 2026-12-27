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
  for (final screen in smallScreens) {
    testWidgets('clinic names are spoken as written, ${screen.label}', (
      tester,
    ) async {
      await pumpVetList(tester, screen);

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
      expect(broken, isNotEmpty);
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

  testWidgets('a one-word clinic name is not split, 360x800', (tester) async {
    await pumpVetList(
      tester,
      const SmallScreen(360, 800),
      clinicName: oneWordClinicName,
    );

    await expectAllTextReadable(tester);
  });
}
