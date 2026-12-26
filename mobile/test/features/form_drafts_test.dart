import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/core/storage/local_user_data_purger.dart';
import 'package:pawmate_mobile/features/health/presentation/add_health_event_screen.dart';
import 'package:pawmate_mobile/features/pets/application/pet_form_draft_provider.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/pets/presentation/create_pet_screen.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_create_provider.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_draft_models.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_create_screen.dart';
import 'package:pawmate_mobile/features/vets/data/vet_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../test_support/empty_vet_api.dart';
import '../test_support/ui_test_helpers.dart';

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));

  testWidgets('BUG-028 the pet form marks every field it insists on', (
    tester,
  ) async {
    await _open(tester, const CreatePetScreen());

    for (final label in ['Giống loài *', 'Màu lông *']) {
      expect(find.text(label, findRichText: true), findsOneWidget);
    }
  });

  testWidgets('BUG-031 a new pet form survives Android stopping the app', (
    tester,
  ) async {
    await _open(tester, const CreatePetScreen());
    await tester.enterText(_field('pet-form-name-field'), 'Bông');
    await tester.enterText(_field('pet-form-color-field'), 'Trắng');
    await tester.pumpAndSettle();
    await _stopByAndroid(tester);

    await _open(tester, const CreatePetScreen());

    expect(find.text('Bông'), findsOneWidget);
    expect(find.text('Trắng'), findsOneWidget);
  });

  testWidgets('BUG-031 a saved pet leaves nothing behind for the next one', (
    tester,
  ) async {
    final container = await _open(tester, const CreatePetScreen());
    await tester.enterText(_field('pet-form-name-field'), 'Bông');
    await tester.pumpAndSettle();
    container.read(petFormDraftProvider.notifier).clear();
    await tester.pumpAndSettle();
    await _stopByAndroid(tester);

    await _open(tester, const CreatePetScreen());

    expect(find.text('Bông'), findsNothing);
  });

  testWidgets('BUG-031 signing out removes unfinished forms', (tester) async {
    await _open(tester, const CreatePetScreen());
    await tester.enterText(_field('pet-form-name-field'), 'Bông');
    await tester.pumpAndSettle();
    await tester.runAsync(
      SharedPreferencesLocalUserDataPurger(tempRoots: () async => []).purge,
    );

    await _open(tester, const CreatePetScreen());

    expect(find.text('Bông'), findsNothing);
  });

  testWidgets('BUG-031 a health note survives Android stopping the app', (
    tester,
  ) async {
    await _open(tester, const AddHealthEventScreen(initialPetId: 'milo'));
    await _enter(tester, 'add-health-clinic-input', 'PetCare');
    await _enter(tester, 'add-health-note-input', 'Sốt nhẹ');
    await _stopByAndroid(tester);

    await _open(tester, const AddHealthEventScreen(initialPetId: 'milo'));
    expect(_text(tester, 'add-health-clinic-input'), 'PetCare');
    expect(_text(tester, 'add-health-note-input'), 'Sốt nhẹ');

    // Another pet's page must not be offered this note.
    await _stopByAndroid(tester);
    await _open(tester, const AddHealthEventScreen(initialPetId: 'mochi'));
    expect(_text(tester, 'add-health-note-input'), isEmpty);
  });

  testWidgets('BUG-031 leaving the health form drops its note', (tester) async {
    await _open(tester, const AddHealthEventScreen(initialPetId: 'milo'));
    await _enter(tester, 'add-health-note-input', 'Sốt nhẹ');
    await tester.pumpWidget(const SizedBox());
    await tester.pumpAndSettle();

    await _open(tester, const AddHealthEventScreen(initialPetId: 'milo'));

    expect(_text(tester, 'add-health-note-input'), isEmpty);
  });

  testWidgets('BUG-031 a lost report survives, without its exact place', (
    tester,
  ) async {
    final lostAt = DateTime(2026, 12, 24, 18, 30);
    final first = await _open(tester, const RescueCreateScreen());
    first.read(rescueCreateProvider.notifier)
      ..setSpecies(RescueDraftSpecies.cat)
      ..setLostAt(lostAt)
      ..setIdentifyingFeatures('Vòng cổ đỏ')
      ..setLocation(
        const RescueDraftLocation(
          latitude: 10.776889,
          longitude: 106.700806,
          formattedAddress: '12 Nguyễn Huệ',
        ),
      );
    await _enter(tester, 'rescue-create-pet-name-field', 'Mochi');
    await _stopByAndroid(tester);

    final second = await _open(tester, const RescueCreateScreen());

    expect(find.text('Mochi'), findsOneWidget);
    final draft = second.read(rescueCreateProvider).draft;
    expect(draft.species, RescueDraftSpecies.cat);
    expect(draft.lostAt, lostAt);
    expect(draft.identifyingFeatures, 'Vòng cổ đỏ');
    expect(draft.exactLocation, isNull);
    final preferences = await SharedPreferences.getInstance();
    final stored = [
      for (final key in preferences.getKeys()) '${preferences.get(key)}',
    ].join();
    expect(stored, isNot(contains('10.776889')));
    expect(stored, isNot(contains('Nguyễn Huệ')));
  });
}

/// Android stops a background app without disposing its widgets, so whatever
/// closing the screen here writes is undone before the next start.
Future<void> _stopByAndroid(WidgetTester tester) async {
  final preferences = await SharedPreferences.getInstance();
  final onDisk = {
    for (final key in preferences.getKeys()) key: preferences.get(key)!,
  };
  await tester.pumpWidget(const SizedBox());
  await tester.pumpAndSettle();
  SharedPreferences.setMockInitialValues(onDisk);
}

Future<ProviderContainer> _open(WidgetTester tester, Widget screen) async {
  await setTestViewport(tester, size: const Size(390, 844));
  final container = ProviderContainer(
    overrides: [
      petBackendListProvider.overrideWith(
        (ref) async => [_pet('milo', 'Milo'), _pet('mochi', 'Mochi Nhỏ')],
      ),
      vetApiProvider.overrideWithValue(EmptyVetApi()),
    ],
  );
  addTearDown(container.dispose);
  await tester.pumpWidget(
    UncontrolledProviderScope(
      key: UniqueKey(),
      container: container,
      child: MaterialApp(theme: AppTheme.light(), home: screen),
    ),
  );
  await tester.pumpAndSettle();
  return container;
}

PetProfile _pet(String id, String name) => PetProfile(
  id: id,
  name: name,
  species: 'dog',
  breed: 'Poodle',
  gender: 'male',
  dateOfBirth: DateTime(2022, 4, 12),
  weightKg: 6.3,
  healthStatus: 'healthy',
);

Finder _field(String key) => find.descendant(
  of: find.byKey(Key(key)),
  matching: find.byType(EditableText),
);

Future<void> _enter(WidgetTester tester, String key, String text) async {
  await tester.scrollUntilVisible(
    _field(key),
    160,
    scrollable: find.byType(Scrollable).first,
  );
  await tester.enterText(_field(key), text);
  await tester.pump(const Duration(milliseconds: 400));
  await tester.pumpAndSettle();
}

String _text(WidgetTester tester, String key) =>
    tester.widget<EditableText>(_field(key)).controller.text;
