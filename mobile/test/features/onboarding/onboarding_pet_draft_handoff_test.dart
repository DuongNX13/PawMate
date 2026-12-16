import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/onboarding/application/onboarding_pet_draft_store.dart';
import 'package:pawmate_mobile/features/pets/presentation/create_pet_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../test_support/ui_test_helpers.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('SharedPreferencesOnboardingPetDraftStore', () {
    test('reads the keys the onboarding screen writes', () async {
      SharedPreferences.setMockInitialValues({
        SharedPreferencesOnboardingPetDraftStore.petNameKey: 'LuLu',
        SharedPreferencesOnboardingPetDraftStore.breedKey: 'Golden',
        SharedPreferencesOnboardingPetDraftStore.ageKey: '2',
        SharedPreferencesOnboardingPetDraftStore.photoPathKey:
            'missing/photo.jpg',
      });

      final draft = await SharedPreferencesOnboardingPetDraftStore().load();

      expect(draft, isNotNull);
      expect(draft!.name, 'LuLu');
      expect(draft.breed, 'Golden');
      expect(draft.ageYears, 2);
      expect(draft.photoPath, isNull, reason: 'unreadable photo is dropped');
    });

    test('returns null for an empty draft and clears every key', () async {
      SharedPreferences.setMockInitialValues({
        SharedPreferencesOnboardingPetDraftStore.petNameKey: 'LuLu',
        SharedPreferencesOnboardingPetDraftStore.ageKey: '',
      });
      final store = SharedPreferencesOnboardingPetDraftStore();

      await store.clear();

      expect(await store.load(), isNull);
      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getKeys(), isEmpty);
    });
  });

  test('age in years becomes an editable birth date estimate', () {
    const draft = OnboardingPetDraft(name: 'LuLu', ageYears: 3);

    final form = draft.toPetFormDraft(DateTime(2026, 12, 2));

    expect(form.name, 'LuLu');
    expect(form.dateOfBirth, DateTime(2023, 12, 2));
  });

  testWidgets('first pet form is prefilled from the onboarding draft', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    final store = _FakeDraftStore(
      const OnboardingPetDraft(name: 'LuLu', breed: 'Golden', ageYears: 2),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [onboardingPetDraftStoreProvider.overrideWithValue(store)],
        child: MaterialApp(
          theme: AppTheme.light(),
          home: const CreatePetScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(_fieldText(tester, 'pet-form-name-field'), 'LuLu');
    expect(_fieldText(tester, 'pet-form-breed-field'), 'Golden');
    expect(store.loadCount, 1);
  });

  testWidgets('edit form ignores the onboarding draft', (tester) async {
    await setTestViewport(tester, size: const Size(390, 844));
    final store = _FakeDraftStore(const OnboardingPetDraft(name: 'LuLu'));

    await tester.pumpWidget(
      ProviderScope(
        overrides: [onboardingPetDraftStoreProvider.overrideWithValue(store)],
        child: MaterialApp(
          theme: AppTheme.light(),
          home: const CreatePetScreen(petId: 'unknown-pet'),
        ),
      ),
    );
    await tester.pump();

    expect(store.loadCount, 0);
  });
}

String _fieldText(WidgetTester tester, String key) {
  final field = find.descendant(
    of: find.byKey(Key(key)),
    matching: find.byType(EditableText),
  );
  return tester.widget<EditableText>(field).controller.text;
}

class _FakeDraftStore implements OnboardingPetDraftStore {
  _FakeDraftStore(this.draft);

  final OnboardingPetDraft? draft;
  int loadCount = 0;
  int clearCount = 0;

  @override
  Future<OnboardingPetDraft?> load() async {
    loadCount++;
    return draft;
  }

  @override
  Future<void> clear() async {
    clearCount++;
  }
}
