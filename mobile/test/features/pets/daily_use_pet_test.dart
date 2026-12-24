import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/data/pet_api.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/pets/presentation/create_pet_screen.dart';
import 'package:pawmate_mobile/features/pets/presentation/pet_detail_screen.dart';

import '../../test_support/ui_test_helpers.dart';

const _deleteButton = Key('pet-form-delete-button');
const _confirmDelete = Key('pet-delete-confirm-button');

void main() {
  testWidgets('BUG-021 saves a weight typed as 12,5', (tester) async {
    final api = _PetApi();
    await _pump(tester, api, '/pets/milo/edit');

    expect(_fieldText(tester, 'pet-form-weight-field'), '6,3');
    await tester.enterText(_field('pet-form-weight-field'), '12,5');
    await tester.tap(find.text('Cập nhật hồ sơ'));
    await tester.pumpAndSettle();

    expect(api.updated?.weightKg, 12.5);
    expect(find.text('12,5 kg'), findsOneWidget);
  });

  testWidgets('BUG-021 states the weight limits with a comma', (tester) async {
    await _pump(tester, _PetApi(), '/pets/milo/edit');

    await tester.enterText(_field('pet-form-weight-field'), '100');
    await tester.tap(find.text('Cập nhật hồ sơ'));
    await tester.pumpAndSettle();

    expect(find.text('Cân nặng phải từ 0,1 đến 99,9 kg'), findsOneWidget);
  });

  testWidgets('BUG-022 does not claim a pet is unneutered', (tester) async {
    await _pump(tester, _PetApi(), '/pets/milo');

    expect(find.text('Triệt sản'), findsOneWidget);
    expect(find.text('Chưa triệt sản'), findsNothing);
  });

  testWidgets('BUG-020 deletes a pet after confirmation', (tester) async {
    final api = _PetApi();
    await _pump(tester, api, '/pets/milo/edit');

    await tester.ensureVisible(find.byKey(_deleteButton));
    await tester.tap(find.byKey(_deleteButton));
    await tester.pumpAndSettle();
    expect(find.text('Xóa hồ sơ của Milo?'), findsOneWidget);
    expect(api.deleted, isEmpty);

    await tester.tap(find.byKey(_confirmDelete));
    await tester.pumpAndSettle();

    expect(api.deleted, ['milo']);
    expect(find.text('Danh sách thú cưng'), findsOneWidget);
    expect(find.text('Đã xóa hồ sơ của Milo.'), findsOneWidget);
  });

  testWidgets('BUG-020 keeps the pet when the owner cancels', (tester) async {
    final api = _PetApi();
    await _pump(tester, api, '/pets/milo/edit');

    await tester.ensureVisible(find.byKey(_deleteButton));
    await tester.tap(find.byKey(_deleteButton));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Giữ lại'));
    await tester.pumpAndSettle();

    expect(api.deleted, isEmpty);
    expect(find.byType(CreatePetScreen), findsOneWidget);
  });

  testWidgets('BUG-020 says why a delete failed and allows a retry', (
    tester,
  ) async {
    final api = _PetApi(failsToDelete: true);
    await _pump(tester, api, '/pets/milo/edit');

    await tester.ensureVisible(find.byKey(_deleteButton));
    await tester.tap(find.byKey(_deleteButton));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(_confirmDelete));
    await tester.pumpAndSettle();

    expect(find.text('Không có mạng.'), findsOneWidget);
    expect(find.byType(CreatePetScreen), findsOneWidget);
    expect(
      tester.widget<TextButton>(find.byKey(_deleteButton)).onPressed,
      isNotNull,
    );
  });

  testWidgets('BUG-020 offers no delete for a new pet', (tester) async {
    await _pump(tester, _PetApi(), '/pets/create');

    expect(find.byType(CreatePetScreen), findsOneWidget);
    expect(find.byKey(_deleteButton), findsNothing);
  });
}

Finder _field(String key) => find.descendant(
  of: find.byKey(Key(key)),
  matching: find.byType(TextFormField),
);

String? _fieldText(WidgetTester tester, String key) =>
    tester.widget<TextFormField>(_field(key)).controller?.text;

Future<void> _pump(WidgetTester tester, _PetApi api, String location) async {
  await setTestViewport(tester, size: const Size(390, 1200));
  final router = GoRouter(
    initialLocation: location,
    routes: [
      GoRoute(
        path: '/pets/list',
        builder: (_, _) => const Scaffold(body: Text('Danh sách thú cưng')),
      ),
      GoRoute(path: '/pets/create', builder: (_, _) => const CreatePetScreen()),
      GoRoute(
        path: '/pets/:id/edit',
        builder: (_, state) =>
            CreatePetScreen(petId: state.pathParameters['id']),
      ),
      GoRoute(
        path: '/pets/:id',
        builder: (_, state) =>
            PetDetailScreen(petId: state.pathParameters['id']!),
      ),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      retry: (_, _) => null,
      overrides: [
        petApiProvider.overrideWithValue(api),
        petAccessTokenProvider.overrideWith((_) async => 'token'),
      ],
      child: MaterialApp.router(theme: AppTheme.light(), routerConfig: router),
    ),
  );
  await tester.pumpAndSettle();
}

class _PetApi extends PetApi {
  _PetApi({this.failsToDelete = false}) : super(Dio());

  final bool failsToDelete;
  final deleted = <String>[];
  UpdatePetProfileInput? updated;

  PetProfile get _pet => PetProfile(
    id: 'milo',
    name: 'Milo',
    species: 'dog',
    breed: 'Poodle',
    gender: 'unknown',
    color: 'Nâu',
    weightKg: updated?.weightKg ?? 6.3,
    healthStatus: 'healthy',
  );

  @override
  Future<List<PetProfile>> listPets({required String accessToken}) async =>
      deleted.isEmpty ? [_pet] : const [];

  @override
  Future<PetProfile> updatePet(
    String petId,
    UpdatePetProfileInput input, {
    required String accessToken,
  }) async {
    updated = input;
    return _pet;
  }

  @override
  Future<void> deletePet(String petId, {required String accessToken}) async {
    if (failsToDelete) throw const PetApiException('Không có mạng.');
    deleted.add(petId);
  }
}
