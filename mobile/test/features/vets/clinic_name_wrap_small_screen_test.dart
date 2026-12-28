// BUG-057 and BUG-068: a web address in a clinic name takes a break at its dot
// only when no line can hold it, on the clinic card and in the suggestion list.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

/// Short and long words before the address, endings of one and two parts, a
/// digit before the dot, and a hyphen or slash that the line may end after. At
/// one size or more, each address fits a line but not what is left of the first.
const _names = [
  'Vet Longkhanh.com',
  'Bệnh viện thú cưng Vet.vn',
  'Phòng khám Longkhanhpets.com',
  'Vet Longkhanhpets.com',
  'Thú y Longkhanhpets.com.vn',
  'Vet Longkhanhpets24.com',
  'Pet-Longkhanhpets.com',
  'Vet/Longkhanhpets.com',
];

/// Wider than a card with 200% text, so these are read at default size only.
/// The first fits a card only with the narrow padding at 320.
const _namesAtDefaultSize = [
  'Pet-Longkhanhveterinary.com.vn',
  'Thú y Longkhanhveterinaryhospital.com',
];

void main() {
  for (final screen in smallScreens.where((screen) => screen.safeArea)) {
    for (final name in [
      ..._names,
      if (screen.textScale == 1) ..._namesAtDefaultSize,
    ]) {
      testWidgets('card keeps each word of "$name" whole, ${screen.label}', (
        tester,
      ) async {
        await pumpVetList(tester, screen, clinicName: name);

        await expectAllTextReadable(tester, shows: [name]);
      });

      testWidgets('suggestion keeps each word of "$name" whole, '
          '${screen.label}', (tester) async {
        await _pumpSuggestion(tester, screen, name);

        await expectAllTextReadable(tester, fromHere: true, shows: [name]);
      });
    }

    // With no break point to remove, the text is read aloud as written.
    testWidgets('an address that fits has no break point, ${screen.label}', (
      tester,
    ) async {
      const name = 'Vet Longkhanh.com';
      await pumpVetList(tester, screen, clinicName: name);
      final card = await _scrollTo(tester, _textReading(name));

      expect(tester.widget<Text>(card).data, name);

      await _pumpSuggestion(tester, screen, name);

      expect(tester.widget<Text>(_textReading(name).last).data, name);
    });

    testWidgets('a suggestion with a break point is read and picked as '
        'written, ${screen.label}', (tester) async {
      const name = wideAddressClinicName;
      await _pumpSuggestion(tester, screen, name);
      final title = find.descendant(
        of: find.byKey(const Key('add-health-clinic-option-vet-1')),
        matching: _textReading(name),
      );
      final text = tester.widget<Text>(title);

      expect(text.data, contains('\u200B'));
      expect(text.semanticsLabel, name);
      expectTouchTarget(
        tester,
        find.byKey(const Key('add-health-clinic-option-vet-1')),
      );

      await tester.tap(title);
      await settleSmallScreen(tester);

      final input = tester.widget<TextField>(
        find.byKey(const Key('add-health-clinic-input')),
      );
      expect(input.controller!.text, name);
    });
  }

  // The name goes under the image, then the card narrows its padding; only
  // then does an address take a break at its dot.
  for (final (name, screen) in const [
    // Wider than the space beside the image.
    ('Vet Longkhanhveterinary.com', SmallScreen(360, 800)),
    // Wider than the card with its usual padding.
    ('Pet-Longkhanhveterinary.com.vn', SmallScreen(320, 568)),
  ]) {
    testWidgets('the card makes room for "$name" before breaking it, '
        '${screen.label}', (tester) async {
      await pumpVetList(tester, screen, clinicName: name);
      final card = await _scrollTo(tester, _textReading(name));

      expect(tester.widget<Text>(card).data, name);
    });
  }
}

Future<void> _pumpSuggestion(
  WidgetTester tester,
  SmallScreen screen,
  String name,
) => pumpAddHealthEvent(
  tester,
  screen,
  form: HealthForm.suggestions,
  onlyClinic: (name: name, address: longAddress),
);

/// The text that reads [value] once its break points are left out.
Finder _textReading(String value) => find.byWidgetPredicate(
  (widget) => widget is Text && widget.data?.replaceAll('\u200B', '') == value,
);

/// The clinic cards are below the map preview, so the list has to move to them.
Future<Finder> _scrollTo(WidgetTester tester, Finder finder) async {
  final position = mainScrollPosition(tester)!;
  while (finder.evaluate().isEmpty &&
      position.pixels < position.maxScrollExtent) {
    position.jumpTo(position.pixels + 200);
    await tester.pump();
  }
  return finder;
}
