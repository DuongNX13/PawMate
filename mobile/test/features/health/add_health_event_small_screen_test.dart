// BUG-057 and BUG-068: the new health event on small phones and large text.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final form in HealthForm.values) {
      testWidgets('every text can be read, ${form.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpAddHealthEvent(tester, screen, form: form);

        await expectAllTextReadable(tester);
      });
    }

    // The audit reads drawn text only, so an input is checked on its own.
    testWidgets('the picked clinic name fits its box, ${screen.label}', (
      tester,
    ) async {
      await pumpAddHealthEvent(tester, screen, form: HealthForm.clinicPicked);
      final input = find.byKey(const Key('add-health-clinic-input'));
      await tester.scrollUntilVisible(
        input,
        120,
        scrollable: find.byType(Scrollable).first,
      );
      final box = tester.state<ScrollableState>(
        find.descendant(of: input, matching: find.byType(Scrollable)),
      );

      expect(tester.widget<TextField>(input).controller!.text, longClinicName);
      expect(box.position.maxScrollExtent, 0);
    });

    testWidgets(
      'every text can be read with the keyboard up, ${screen.label}',
      (tester) async {
        await pumpAddHealthEvent(tester, screen);
        await showKeyboard(tester);

        await expectAllTextReadable(tester);
      },
    );

    // Not merely scrollable into view: the button has a row of its own, so it
    // never sits on a field at any scroll position.
    testWidgets('the save button never covers the form, ${screen.label}', (
      tester,
    ) async {
      await pumpAddHealthEvent(tester, screen);
      final save = find.byKey(const Key('add-health-save-button'));
      final form = find.byWidgetPredicate(
        (widget) =>
            widget is ListView && widget.scrollDirection == Axis.vertical,
      );

      expect(
        tester.getRect(save).top,
        greaterThanOrEqualTo(tester.getRect(form).bottom),
      );
      expectTouchTarget(tester, save);
    });
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpAddHealthEvent(tester, screen, form: HealthForm.filled);

      await expectNoOverflowAnywhere(tester);
    });
  }
}
