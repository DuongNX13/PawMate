// BUG-057 and BUG-068: the lost pet form on small phones and with large text.
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_create_provider.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_draft_models.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_create_screen.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final form in RescueForm.values) {
      testWidgets('every text can be read, ${form.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpRescueCreate(tester, screen, form: form);

        await expectAllTextReadable(tester, shows: rescueFormShows[form]!);
        _expectSpecies(tester, form);
      });
    }

    testWidgets(
      'every text can be read with the keyboard up, ${screen.label}',
      (tester) async {
        await pumpRescueCreate(tester, screen, form: RescueForm.filled);
        await showKeyboard(tester);

        await expectAllTextReadable(
          tester,
          shows: rescueFormShows[RescueForm.filled]!,
        );
      },
    );

    testWidgets('a wrapped name stays one line of text, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueCreate(tester, screen);
      final field = find.descendant(
        of: find.byKey(const Key('rescue-create-pet-name-field')),
        matching: find.byType(EditableText),
      );

      await tester.enterText(field, 'Công Chúa\nBông Xù');
      await settleSmallScreen(tester);

      final typed = tester.widget<EditableText>(field);
      expect(typed.controller.text, 'Công ChúaBông Xù');
      expect(typed.textInputAction, TextInputAction.next);
      expect(typed.keyboardType, TextInputType.text);
    });

    testWidgets('species choices stay easy to tap, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueCreate(tester, screen);

      for (final label in ['Chó', 'Mèo', 'Khác']) {
        final option = find.ancestor(
          of: find.text(label),
          matching: find.byType(InkWell),
        );
        await tester.ensureVisible(option.first);
        await tester.pump();
        expectTouchTarget(tester, option.first);
        // Icon and label stay off the rounded ends of the pill.
        final pill = tester.getRect(option.first);
        final icon = tester.getRect(
          find.descendant(
            of: option.first,
            matching: find.byIcon(Icons.pets_rounded),
          ),
        );
        expect(icon.left - pill.left, greaterThanOrEqualTo(4));
        expect(
          pill.right - tester.getRect(find.text(label)).right,
          greaterThanOrEqualTo(4),
        );
      }
    });
  }

  for (final screen in smallScreens.where((screen) => screen.textScale == 1)) {
    testWidgets('empty name and breed are one line high, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueCreate(tester, screen, form: RescueForm.blank);

      for (final key in [
        'rescue-create-pet-name-field',
        'rescue-create-breed-field',
      ]) {
        // The list builds a field only once it is near the screen.
        await tester.scrollUntilVisible(
          find.byKey(Key(key)),
          100,
          scrollable: find
              .descendant(
                of: find.byKey(const Key('rescue-create-form')),
                matching: find.byType(Scrollable),
              )
              .first,
        );
        final field = find.descendant(
          of: find.byKey(Key(key)),
          matching: find.byType(EditableText),
        );
        expect(tester.getSize(field).height, lessThan(40), reason: key);
      }
    });
  }

  // The address comes from the map and can need more than two lines.
  for (final screen in [...smallScreens, ...largeTextNarrowScreens]) {
    testWidgets('a very long address is shown in full, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueCreate(tester, screen, address: veryLongAddress);

      await expectAllTextReadable(tester);
    });
  }

  // The pill's own measure has to agree with how the address is drawn.
  for (final screen in smallScreens.where((screen) => screen.textScale == 1)) {
    testWidgets('an address of any length is shown in full, ${screen.label}', (
      tester,
    ) async {
      await pumpRescueCreate(tester, screen);
      final notifier = ProviderScope.containerOf(
        tester.element(find.byType(RescueCreateScreen)),
      ).read(rescueCreateProvider.notifier);
      final words = veryLongAddress.split(' ');

      for (var count = 8; count <= words.length; count++) {
        notifier.setLocation(
          RescueDraftLocation(
            latitude: 10.7769,
            longitude: 106.7009,
            formattedAddress: words.take(count).join(' '),
          ),
        );
        await settleSmallScreen(tester);

        await expectAllTextReadable(tester);
      }
    });
  }

  // The map only gives up its shape when the address would be cut.
  final mapShape = find.descendant(
    of: find.byKey(const Key('rescue-create-location-card')),
    matching: find.byType(AspectRatio),
  );
  for (final screen in smallScreens.where((screen) => screen.textScale == 1)) {
    testWidgets('the map keeps its shape for an address that fits, '
        '${screen.label}', (tester) async {
      await pumpRescueCreate(tester, screen);
      await tester.scrollUntilVisible(
        find.byKey(const Key('rescue-create-location-card')),
        120,
        scrollable: find
            .descendant(
              of: find.byKey(const Key('rescue-create-form')),
              matching: find.byType(Scrollable),
            )
            .first,
      );

      expect(mapShape, findsOneWidget);
    });
  }

  // Two big lines would touch the round ends of the pill.
  testWidgets('large text gives even a short address the taller box', (
    tester,
  ) async {
    await pumpRescueCreate(
      tester,
      const SmallScreen(390, 844, textScale: 2),
      address: 'Quận 1, TP Hồ Chí Minh',
    );
    await tester.scrollUntilVisible(
      find.byKey(const Key('rescue-create-location-card')),
      120,
      scrollable: find
          .descendant(
            of: find.byKey(const Key('rescue-create-form')),
            matching: find.byType(Scrollable),
          )
          .first,
    );

    expect(mapShape, findsNothing);
  });

  testWidgets('the design size still keeps the map shape', (tester) async {
    await pumpRescueCreate(tester, designScreen, address: veryLongAddress);

    expect(mapShape, findsOneWidget);
  });

  // The breed box takes 100 characters; all of them have to be on show.
  const longestBreeds = {
    'Vietnamese capitals': 'MƯỚP TRẮNG ',
    'wide capitals': 'WWWWWWWWW ',
    'one endless word': 'W',
  };
  for (final screen in smallScreens) {
    for (final MapEntry(key: name, value: unit) in longestBreeds.entries) {
      testWidgets('the breed box shows 100 characters of $name, '
          '${screen.label}', (tester) async {
        final breed = (unit * 100).substring(0, 100);
        await pumpRescueCreate(tester, screen, form: RescueForm.blank);
        final box = find.byKey(const Key('rescue-create-breed-field'));
        await tester.scrollUntilVisible(
          box,
          120,
          scrollable: find
              .descendant(
                of: find.byKey(const Key('rescue-create-form')),
                matching: find.byType(Scrollable),
              )
              .first,
        );
        final input = find.descendant(
          of: box,
          matching: find.byType(EditableText),
        );

        await tester.enterText(input, breed);
        await settleSmallScreen(tester);

        expect(tester.widget<EditableText>(input).controller.text, breed);
        final scroller = tester.state<ScrollableState>(
          find.descendant(of: box, matching: find.byType(Scrollable)),
        );
        expect(scroller.position.maxScrollExtent, 0);
      });
    }
  }

  for (final screen in largeTextNarrowScreens) {
    for (final form in RescueForm.values) {
      testWidgets('large text stays readable, ${form.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpRescueCreate(tester, screen, form: form);

        await expectAllTextReadable(tester, shows: rescueFormShows[form]!);
        _expectSpecies(tester, form);
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpRescueCreate(tester, screen, form: RescueForm.filled);

      await expectNoOverflowAnywhere(tester);
    });
  }
}

/// No text names the chosen species, so it is asked of the draft.
void _expectSpecies(WidgetTester tester, RescueForm form) {
  final draft = ProviderScope.containerOf(
    tester.element(find.byType(RescueCreateScreen)),
  ).read(rescueCreateProvider).draft;
  expect(draft.species == RescueDraftSpecies.other, form == RescueForm.filled);
}
