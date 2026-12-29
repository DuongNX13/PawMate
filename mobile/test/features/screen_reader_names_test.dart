// BUG-080: what TalkBack reads on forms and maps, found by walking the app.
import 'dart:ui' show Tristate;

import 'package:flutter/material.dart';
import 'package:flutter/semantics.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/pets/presentation/create_pet_screen.dart';
import 'package:pawmate_mobile/features/vets/domain/vet_map_models.dart';
import 'package:pawmate_mobile/features/vets/presentation/vet_map_canvas.dart';

import '../test_support/small_screen_fixtures.dart';
import '../test_support/small_screen_harness.dart';
import '../test_support/ui_test_helpers.dart';

void main() {
  testWidgets('pet form fields are read with their names', (tester) async {
    final handle = tester.ensureSemantics();
    await setTestViewport(tester, size: const Size(390, 1400));
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.light(),
          home: const CreatePetScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final fields = [
      for (final field in find.byType(EditableText).evaluate())
        tester
            .getSemantics(find.byWidget(field.widget))
            .getSemanticsData()
            .label,
    ];
    expect(fields, [
      startsWith('Tên thú cưng, bắt buộc'),
      startsWith('Giống loài, bắt buộc'),
      startsWith('Cân nặng (kg)'),
      startsWith('Màu lông, bắt buộc'),
      startsWith('Số Microchip (nếu có)'),
    ]);
    _expectButton(tester, 'pet-form-date-field', 'Ngày sinh\nChọn ngày');
    _expectButton(tester, 'pet-form-avatar-picker', 'Thêm ảnh thú cưng');
    handle.dispose();
  });

  testWidgets('the health form says what each choice is', (tester) async {
    final handle = tester.ensureSemantics();
    await pumpAddHealthEvent(tester, const SmallScreen(390, 1600));

    final chosen = _expectButton(
      tester,
      'add-health-event-type-vaccination',
      'Tiêm phòng',
    );
    final other = _expectButton(
      tester,
      'add-health-event-type-checkup',
      'Khám định kỳ',
    );
    expect(chosen.flagsCollection.isSelected, Tristate.isTrue);
    expect(other.flagsCollection.isSelected, Tristate.isFalse);
    _expectButton(
      tester,
      'add-health-date-field',
      startsWith('Ngày thực hiện'),
    );
    _expectButton(tester, 'add-health-time-field', startsWith('Giờ'));
    _expectName(tester, 'add-health-clinic-input', 'Phòng khám, tùy chọn');
    _expectName(tester, 'add-health-note-input', 'Ghi chú sức khỏe');
    handle.dispose();
  });

  testWidgets('the vet map has a name', (tester) async {
    final handle = tester.ensureSemantics();
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        home: VetRasterMapCanvas(
          center: const VetMapLocation(latitude: 10.77, longitude: 106.7),
          items: const [],
          mapStyle: VetMapStyle.standard,
          onMarkerTap: (_) {},
          onMapUnavailable: (_) {},
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 1));

    expect(_unnamed(tester), isEmpty);
    expect(find.bySemanticsLabel('Bản đồ phòng khám'), findsOneWidget);
    handle.dispose();
  });
}

SemanticsData _data(WidgetTester tester, String key) =>
    tester.getSemantics(find.byKey(Key(key))).getSemanticsData();

SemanticsData _expectButton(WidgetTester tester, String key, Object label) {
  // The key may sit on a column that also holds the visible label.
  final button = find.descendant(
    of: find.byKey(Key(key)),
    matching: find.byType(InkWell),
    matchRoot: true,
  );
  final data = tester.getSemantics(button).getSemanticsData();
  expect(data.label, label);
  expect(data.flagsCollection.isButton, isTrue, reason: key);
  expect(data.hasAction(SemanticsAction.tap), isTrue, reason: key);
  return data;
}

void _expectName(WidgetTester tester, String key, String name) {
  final data = _data(tester, key);
  expect(data.label, startsWith(name));
  expect(data.flagsCollection.isTextField, isTrue, reason: key);
}

/// Everything the reader can act on but has no words for.
List<SemanticsData> _unnamed(WidgetTester tester) {
  final found = <SemanticsData>[];
  void visit(SemanticsNode node) {
    final data = node.getSemanticsData();
    final acts =
        data.hasAction(SemanticsAction.tap) ||
        data.hasAction(SemanticsAction.longPress);
    if (acts && '${data.label}${data.tooltip}${data.value}'.trim().isEmpty) {
      found.add(data);
    }
    node.visitChildren((child) {
      visit(child);
      return true;
    });
  }

  visit(tester.getSemantics(find.byType(MaterialApp)));
  return found;
}
