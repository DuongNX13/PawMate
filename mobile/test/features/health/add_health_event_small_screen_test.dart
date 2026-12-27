// BUG-057 and BUG-068: the new health event on small phones and large text.
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';
import '../../test_support/text_layout_audit.dart';

void main() {
  for (final screen in smallScreens) {
    for (final form in HealthForm.values) {
      testWidgets('every text can be read, ${form.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpAddHealthEvent(tester, screen, form: form);

        await expectAllTextReadable(
          tester,
          fromHere: form.staysAtClinic,
          shows: healthShows[form]!,
        );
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
      // The web address that ends the name is not cut in two.
      final address = RegExp(r'\S+$').firstMatch(longClinicName)!;
      final lines = (await _clinicText(tester)).getBoxesForSelection(
        TextSelection(baseOffset: address.start, extentOffset: address.end),
      );
      expect(lines.map((line) => line.top).toSet(), hasLength(1));
    });

    testWidgets(
      'every text can be read with the keyboard up, ${screen.label}',
      (tester) async {
        await pumpAddHealthEvent(tester, screen);
        await showKeyboard(tester);

        await expectAllTextReadable(
          tester,
          shows: healthShows[HealthForm.filled]!,
        );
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

  for (final screen in smallScreens) {
    testWidgets('the form ends just above the save button, ${screen.label}', (
      tester,
    ) async {
      await pumpAddHealthEvent(tester, screen);
      await scrollToEnd(tester);

      final note = tester.getRect(
        find.byKey(const Key('add-health-note-input')),
      );
      final save = tester.getRect(
        find.byKey(const Key('add-health-save-button')),
      );
      expect(save.top - note.bottom, lessThan(40));
    });
  }

  testWidgets('the clinic box takes one line again after a short name', (
    tester,
  ) async {
    // Large enough for the hint to need two lines.
    await pumpAddHealthEvent(
      tester,
      const SmallScreen(390, 844, textScale: 2),
      form: HealthForm.initial,
    );
    final input = find.byKey(const Key('add-health-clinic-input'));
    await tester.scrollUntilVisible(
      input,
      120,
      scrollable: find.byType(Scrollable).first,
    );
    final withHint = tester.getSize(input).height;

    await tester.enterText(input, 'An');
    await settleSmallScreen(tester);

    expect(tester.getSize(input).height, lessThan(withHint));
  });

  testWidgets('typing goes on when a long word moves the icon up', (
    tester,
  ) async {
    await pumpAddHealthEvent(
      tester,
      const SmallScreen(390, 844, textScale: 2),
      form: HealthForm.initial,
    );
    final input = find.byKey(const Key('add-health-clinic-input'));
    await tester.scrollUntilVisible(
      input,
      120,
      scrollable: find.byType(Scrollable).first,
    );
    final editable = find.descendant(
      of: input,
      matching: find.byType(EditableText),
    );
    final icon = find.byIcon(Icons.search_rounded);

    await tester.enterText(input, 'Longkhanhpets.com');
    await settleSmallScreen(tester);
    final state = tester.state<EditableTextState>(editable);

    expect(
      tester.getRect(icon).bottom,
      lessThanOrEqualTo(tester.getRect(editable).top),
    );
    expect(state.widget.focusNode.hasFocus, isTrue);

    // The open keyboard still writes into the same field.
    tester.testTextInput.updateEditingValue(const TextEditingValue(text: 'An'));
    await settleSmallScreen(tester);

    expect(tester.state<EditableTextState>(editable), same(state));
    expect(tester.widget<TextField>(input).controller!.text, 'An');
    expect(state.widget.focusNode.hasFocus, isTrue);
    expect(tester.testTextInput.isVisible, isTrue);
    expect(
      tester.getRect(icon).right,
      lessThanOrEqualTo(tester.getRect(editable).left),
    );
  });

  testWidgets('the icon stays beside a long word at the design size', (
    tester,
  ) async {
    await pumpAddHealthEvent(tester, designScreen, form: HealthForm.initial);
    final input = find.byKey(const Key('add-health-clinic-input'));
    await tester.scrollUntilVisible(
      input,
      120,
      scrollable: find.byType(Scrollable).first,
    );

    await tester.enterText(input, 'W' * 60);
    await settleSmallScreen(tester);

    final editable = find.descendant(
      of: input,
      matching: find.byType(EditableText),
    );
    expect(
      tester.getRect(find.byIcon(Icons.search_rounded)).right,
      lessThanOrEqualTo(tester.getRect(editable).left),
    );
  });

  for (final screen in largeTextNarrowScreens) {
    for (final form in HealthForm.values) {
      testWidgets('large text stays readable, ${form.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpAddHealthEvent(tester, screen, form: form);

        if (form != HealthForm.clinicPicked || screen.width != 320) {
          await expectAllTextReadable(
            tester,
            fromHere: form.staysAtClinic,
            shows: healthShows[form]!,
          );
          return;
        }
        // At 320 with 200% text the web address in the clinic name is wider
        // than the whole card, so it has to break. Nothing else may be wrong.
        final read = <String>{};
        final issues = await auditText(tester, read: read);
        expect(read, containsAll(healthShows[form]!));
        expect(issues.map((issue) => '$issue'), [
          'brokenWord: "$longClinicName" (Longkhanhpets.com)',
        ]);
        final text = await _clinicText(tester);
        final address = TextPainter(
          text: TextSpan(text: 'Longkhanhpets.com', style: text.text!.style),
          textDirection: TextDirection.ltr,
          textScaler: text.textScaler,
        )..layout();
        expect(address.width, greaterThan(screen.width - 32));
        address.dispose();
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpAddHealthEvent(tester, screen, form: HealthForm.filled);

      await expectNoOverflowAnywhere(tester);
    });
  }

  for (final screen in [...smallScreens, ...largeTextNarrowScreens]) {
    testWidgets('a one-word pet name is not split, ${screen.label}', (
      tester,
    ) async {
      await pumpAddHealthEvent(
        tester,
        screen,
        form: HealthForm.initial,
        petName: oneWordPetName,
      );

      await expectAllTextReadable(tester);
    });
  }

  // The icon gets a row of its own when a word is long. That row is still part
  // of the field.
  for (final screen in [
    ...smallScreens,
    ...largeTextNarrowScreens,
    designScreen,
  ]) {
    testWidgets('a tap anywhere in the clinic box opens the keyboard, '
        '${screen.label}', (tester) async {
      await pumpAddHealthEvent(tester, screen, form: HealthForm.clinicPicked);
      final input = find.byKey(const Key('add-health-clinic-input'));
      await tester.scrollUntilVisible(
        input,
        120,
        scrollable: find.byType(Scrollable).first,
      );
      await _expectTapsOpenKeyboard(tester);

      // A word too long to stay beside the icon on a narrow phone.
      await tester.enterText(input, oneWordClinicName);
      await tester.pump(const Duration(seconds: 1));
      await _expectTapsOpenKeyboard(tester);
    });
  }

  // The list of clinics that opens while a name is typed. Reading the form
  // from its top would drop the list, so it is read from the clinic field down.
  for (final screen in smallScreens) {
    for (final keyboard in [false, true]) {
      testWidgets('the suggested clinics can be read and picked, '
          '${keyboard ? 'keyboard up, ' : ''}${screen.label}', (tester) async {
        await pumpAddHealthEvent(tester, screen, form: HealthForm.suggestions);
        if (keyboard) await showKeyboard(tester);
        expect(_suggestions, findsNWidgets(3));

        await expectAllTextReadable(
          tester,
          fromHere: true,
          shows: healthShows[HealthForm.suggestions]!,
        );

        expect(_suggestions, findsNWidgets(3));
        for (var index = 0; index < 3; index++) {
          expectTouchTarget(tester, _suggestions.at(index));
        }
        final option = find.byKey(const Key('add-health-clinic-option-vet-3'));
        await tester.ensureVisible(option);
        await settleSmallScreen(tester);
        await tester.tap(option);
        await settleSmallScreen(tester);

        expect(_suggestions, findsNothing);
        final input = tester.widget<TextField>(
          find.byKey(const Key('add-health-clinic-input')),
        );
        expect(input.controller!.text, 'Phòng khám Bưởi');
      });
    }
  }

  // One row with a long word moves the icon of every row, to keep them level.
  testWidgets('every suggestion icon gets its own row, 390x844 text 200%', (
    tester,
  ) async {
    await pumpAddHealthEvent(
      tester,
      const SmallScreen(390, 844, textScale: 2),
      form: HealthForm.suggestions,
    );

    _expectIcons(tester, above: true, rows: 3);
    // The texts take the width of the list, at most 16 dp from each side.
    for (var index = 0; index < 3; index++) {
      final row = tester.getRect(_suggestions.at(index));
      final texts = find.descendant(
        of: _suggestions.at(index),
        matching: find.byType(RichText),
      );
      // The icon is drawn as text too, so it comes first.
      for (var at = 1; at < texts.evaluate().length; at++) {
        final paragraph = tester.renderObject<RenderParagraph>(texts.at(at));
        expect(
          paragraph.constraints.maxWidth,
          greaterThanOrEqualTo(row.width - 32),
        );
        expect(tester.getRect(texts.at(at)).left - row.left, lessThan(16.5));
      }
    }
  });

  testWidgets('a word just too wide to stay beside the icon moves it up', (
    tester,
  ) async {
    // 213 wide, where 208 is left beside the icon.
    const name = 'Longkhanhveterinaryclinic';
    await pumpAddHealthEvent(
      tester,
      const SmallScreen(320, 568),
      form: HealthForm.suggestions,
      onlyClinic: (name: name, address: longAddress),
    );

    _expectIcons(tester, above: true, rows: 1);
    await expectAllTextReadable(
      tester,
      fromHere: true,
      shows: [name, longAddress],
    );
  });

  testWidgets('a long word in an address moves the icon up too', (
    tester,
  ) async {
    const clinic = (
      name: 'Phòng khám Bưởi',
      address: 'Khu Longkhanhveterinaryclinic, Quận 1',
    );
    await pumpAddHealthEvent(
      tester,
      const SmallScreen(390, 844, textScale: 2),
      form: HealthForm.suggestions,
      onlyClinic: clinic,
    );

    _expectIcons(tester, above: true, rows: 1);
    await expectAllTextReadable(
      tester,
      fromHere: true,
      shows: [clinic.name, clinic.address],
    );
  });

  for (final screen in smallScreens.where((screen) => screen.width == 320)) {
    testWidgets('a one-word clinic name is suggested whole, ${screen.label}', (
      tester,
    ) async {
      await pumpAddHealthEvent(
        tester,
        screen,
        form: HealthForm.suggestions,
        onlyClinic: (name: oneWordClinicName, address: longAddress),
      );

      _expectIcons(tester, above: true, rows: 1);
      await expectAllTextReadable(
        tester,
        fromHere: true,
        shows: [oneWordClinicName, longAddress],
      );
    });
  }

  for (final screen in smallScreens.where((screen) => screen.textScale == 1)) {
    testWidgets('the suggestion icons stay beside words that fit, '
        '${screen.label}', (tester) async {
      await pumpAddHealthEvent(tester, screen, form: HealthForm.suggestions);

      _expectIcons(tester, above: false, rows: 3);
    });
  }

  testWidgets('the suggestion icons stay beside at the design size', (
    tester,
  ) async {
    await pumpAddHealthEvent(
      tester,
      designScreen,
      form: HealthForm.suggestions,
      onlyClinic: (name: 'W' * 40, address: longAddress),
    );

    _expectIcons(tester, above: false, rows: 1);
  });

  for (final screen in const [
    SmallScreen(360, 800),
    SmallScreen(390, 844, textScale: 2),
  ]) {
    testWidgets('a suggestion is read as its name and address, '
        '${screen.label}', (tester) async {
      final semantics = tester.ensureSemantics();
      await pumpAddHealthEvent(tester, screen, form: HealthForm.suggestions);
      final option = find.byKey(const Key('add-health-clinic-option-vet-1'));

      expect(
        tester.getSemantics(option).label,
        '$longClinicName\n$longAddress',
      );
      semantics.dispose();
    });
  }

  testWidgets('the clinic box adds no button for a screen reader', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    // Here the icon has a row of its own, outside the input widget.
    await pumpAddHealthEvent(
      tester,
      const SmallScreen(390, 844, textScale: 2),
      form: HealthForm.clinicPicked,
    );
    final text = await _clinicText(tester);
    final icon = find.byIcon(Icons.search_rounded);
    expect(
      tester.getRect(icon).bottom,
      lessThanOrEqualTo(text.localToGlobal(Offset.zero).dy),
    );

    final node = tester.getSemantics(icon).getSemanticsData();

    // What is read over the icon is the input, not a second, unnamed button.
    expect(node.flagsCollection.isTextField, isTrue);
    semantics.dispose();
  });
}

final _suggestions = find.byWidgetPredicate(
  (widget) =>
      widget is ListTile &&
      '${widget.key}'.contains('add-health-clinic-option-'),
);

/// Whether the hospital icon of each suggestion has a row of its own above the
/// name, or sits beside it.
void _expectIcons(
  WidgetTester tester, {
  required bool above,
  required int rows,
}) {
  expect(_suggestions, findsNWidgets(rows));
  for (var index = 0; index < rows; index++) {
    final row = _suggestions.at(index);
    final icon = tester.getRect(
      find.descendant(
        of: row,
        matching: find.byIcon(Icons.local_hospital_outlined),
      ),
    );
    final name = tester.getRect(
      find.descendant(of: row, matching: find.byType(Text)).first,
    );
    if (above) {
      expect(icon.bottom, lessThanOrEqualTo(name.top), reason: 'row $index');
      expect(icon.left, moreOrLessEquals(name.left, epsilon: 0.5));
    } else {
      expect(icon.right, lessThanOrEqualTo(name.left), reason: 'row $index');
    }
  }
}

/// Taps the icon and each edge of the clinic box, with the field first out of
/// focus, then in focus with the keyboard closed.
Future<void> _expectTapsOpenKeyboard(WidgetTester tester) async {
  final input = find.byKey(const Key('add-health-clinic-input'));
  final box = find.ancestor(of: input, matching: find.byType(Container)).first;
  EditableTextState field() => tester.state<EditableTextState>(
    find.descendant(of: input, matching: find.byType(EditableText)),
  );
  final points = <String, Offset Function()>{
    'icon': () => tester.getCenter(find.byIcon(Icons.search_rounded)),
    'left edge': () => tester.getRect(box).centerLeft + const Offset(5, 0),
    'right edge': () => tester.getRect(box).centerRight - const Offset(5, 0),
    'top edge': () => tester.getRect(box).topCenter + const Offset(0, 2),
    'bottom edge': () => tester.getRect(box).bottomCenter - const Offset(0, 2),
  };

  for (final MapEntry(key: name, value: point) in points.entries) {
    for (final focused in [false, true]) {
      if (focused) {
        field().requestKeyboard();
      } else {
        field().widget.focusNode.unfocus();
      }
      await tester.pump(const Duration(seconds: 1));
      tester.testTextInput.hide();
      await Scrollable.ensureVisible(tester.element(box), alignment: 0.5);
      // The cursor handle of the last tap can lie over the box and take this one.
      field().selectionOverlay?.hideHandles();
      await tester.pump(const Duration(seconds: 1));

      await tester.tapAt(point());
      await tester.pump(const Duration(seconds: 1));

      final reason = '$name, ${focused ? 'in' : 'out of'} focus';
      expect(tester.testTextInput.isVisible, isTrue, reason: reason);
      expect(field().widget.focusNode.hasFocus, isTrue, reason: reason);
    }
  }
}

/// The text as drawn inside the clinic field.
Future<RenderEditable> _clinicText(WidgetTester tester) async {
  final input = find.byKey(const Key('add-health-clinic-input'));
  await tester.scrollUntilVisible(
    input,
    120,
    scrollable: find.byType(Scrollable).first,
  );
  return tester
      .state<EditableTextState>(
        find.descendant(of: input, matching: find.byType(EditableText)),
      )
      .renderEditable;
}
