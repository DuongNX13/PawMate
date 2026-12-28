// BUG-057: the adoption profile on small phones and with large text.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final view in AdoptionView.values) {
      testWidgets('every text can be read, ${view.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpAdoptionProfile(tester, screen, view: view);

        await expectAllTextReadable(tester, shows: adoptionShows[view]!);
        _expectSaved(view);
      });
    }

    testWidgets('both actions stay easy to tap, ${screen.label}', (
      tester,
    ) async {
      await pumpAdoptionProfile(tester, screen);

      expectTouchTarget(
        tester,
        find.byKey(const Key('adoption-profile-save-action')),
      );
      expectTouchTarget(
        tester,
        find.ancestor(
          of: find.text('Gửi yêu cầu nhận nuôi'),
          matching: find.byType(InkWell),
        ),
      );
    });
  }

  for (final screen in smallScreens) {
    testWidgets('the request label has room around it, ${screen.label}', (
      tester,
    ) async {
      await pumpAdoptionProfile(tester, screen);
      final label = find.text('Gửi yêu cầu nhận nuôi');
      final button = tester.getRect(
        find.ancestor(of: label, matching: find.byType(InkWell)).first,
      );

      final text = tester.getRect(label);
      expect(text.top - button.top, greaterThanOrEqualTo(8));
      expect(button.bottom - text.bottom, greaterThanOrEqualTo(8));
    });
  }

  for (final screen in largeTextNarrowScreens) {
    for (final view in AdoptionView.values) {
      testWidgets('large text stays readable, ${view.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpAdoptionProfile(tester, screen, view: view);

        await expectAllTextReadable(tester, shows: adoptionShows[view]!);
        _expectSaved(view);
      });
    }
  }

  // Traits are typed by the listing's owner and can be long.
  const longTraits = {
    'a long single one': ['Đã tiêm phòng đầy đủ và tẩy giun định kỳ'],
    'a long pair': ['Thân thiện với trẻ em', 'Đã tiêm phòng đầy đủ'],
    'a long third one': [
      'Hiền',
      'Ngoan',
      'Đã tiêm phòng đầy đủ và tẩy giun định kỳ mỗi ba tháng',
    ],
  };
  for (final screen in [...smallScreens, ...largeTextNarrowScreens]) {
    for (final MapEntry(key: name, value: traits) in longTraits.entries) {
      testWidgets('traits are shown in full, $name, ${screen.label}', (
        tester,
      ) async {
        await pumpAdoptionProfile(tester, screen, traits: traits);

        await expectAllTextReadable(tester);
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpAdoptionProfile(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }
}

/// A saved listing is told apart by the filled heart of its save action.
void _expectSaved(AdoptionView view) {
  final filled = find.descendant(
    of: find.byKey(const Key('adoption-profile-save-action')),
    matching: find.byIcon(Icons.favorite),
  );
  if (view == AdoptionView.saved) expect(filled, findsOneWidget);
  if (view == AdoptionView.requestable) expect(filled, findsNothing);
}
