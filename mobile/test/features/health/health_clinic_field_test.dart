import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/health/application/health_record_providers.dart';
import 'package:pawmate_mobile/features/health/data/health_record_api.dart';
import 'package:pawmate_mobile/features/health/domain/health_record.dart';
import 'package:pawmate_mobile/features/health/presentation/add_health_event_screen.dart';
import 'package:pawmate_mobile/features/health/presentation/health_timeline_screen.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_providers.dart';
import 'package:pawmate_mobile/features/vets/data/vet_api.dart';
import 'package:pawmate_mobile/features/vets/domain/vet_models.dart';

import '../../test_support/ui_test_helpers.dart';

const _clinicInput = Key('add-health-clinic-input');
const _noteInput = Key('add-health-note-input');
const _suggestion = Key('add-health-clinic-option-dn-071');

void main() {
  testWidgets('BUG-027 the form offers every type of the filter', (
    tester,
  ) async {
    await _pumpForm(tester, health: _HealthApi(), vets: _VetApi());

    for (final type in [
      'vaccination',
      'checkup',
      'deworming',
      'medication',
      'allergy',
    ]) {
      expect(find.byKey(Key('add-health-event-type-$type')), findsOneWidget);
    }
  });

  testWidgets('BUG-050 keeps the note within 500 characters', (tester) async {
    final health = _HealthApi();
    await _pumpForm(tester, health: health, vets: _VetApi());

    await _typeClinic(tester, 'Ngoài danh sách');
    await tester.enterText(find.byKey(_noteInput), 'a' * 500);
    await _save(tester);

    expect(health.input, isNull);
    expect(find.textContaining('tối đa 500 ký tự'), findsOneWidget);
  });

  testWidgets('BUG-003 sends the id of the clinic picked from the list', (
    tester,
  ) async {
    final health = _HealthApi();
    final vets = _VetApi();
    await _pumpForm(tester, health: health, vets: vets);

    await _typeClinic(tester, 'pet health');
    expect(vets.keywords, ['pet health']);
    await tester.tap(find.byKey(_suggestion));
    await tester.pumpAndSettle();

    expect(find.byKey(_suggestion), findsNothing);
    expect(
      tester.widget<TextField>(find.byKey(_clinicInput)).controller?.text,
      'Pet Health',
    );
    await _save(tester);
    expect(health.input?.vetId, 'dn-071');
    expect(health.input?.note, isEmpty);
  });

  testWidgets('BUG-003 keeps a clinic outside the list in the note', (
    tester,
  ) async {
    final health = _HealthApi();
    await _pumpForm(
      tester,
      health: health,
      vets: _VetApi(items: const []),
    );

    await _typeClinic(tester, 'Thú y cô Hoa');
    expect(find.textContaining('ghi vào ghi chú'), findsOneWidget);
    await tester.enterText(find.byKey(_noteInput), 'Tiêm mũi 2');
    await _save(tester);

    expect(health.input?.vetId, isNull);
    expect(health.input?.note, 'Phòng khám: Thú y cô Hoa\nTiêm mũi 2');
  });

  testWidgets('BUG-003 editing the name drops the picked clinic', (
    tester,
  ) async {
    final health = _HealthApi();
    await _pumpForm(tester, health: health, vets: _VetApi());

    await _typeClinic(tester, 'pet health');
    await tester.tap(find.byKey(_suggestion));
    await tester.pumpAndSettle();
    await _typeClinic(tester, 'Pet Health 2');
    await _save(tester);

    expect(health.input?.vetId, isNull);
    expect(health.input?.note, 'Phòng khám: Pet Health 2');
  });

  testWidgets('BUG-003 still saves when the clinic list cannot load', (
    tester,
  ) async {
    final health = _HealthApi();
    await _pumpForm(tester, health: health, vets: _VetApi(fails: true));

    await _typeClinic(tester, 'Pet Health');
    expect(tester.takeException(), isNull);
    expect(find.textContaining('ghi vào ghi chú'), findsOneWidget);
    await _save(tester);

    expect(health.input?.note, 'Phòng khám: Pet Health');
  });

  testWidgets('BUG-003 the timeline names the clinic, never its id', (
    tester,
  ) async {
    await _pump(
      tester,
      const HealthTimelineScreen(),
      health: _HealthApi(
        records: [
          HealthRecord.fromJson(const {
            'id': 'r1',
            'petId': 'milo',
            'type': 'vaccination',
            'date': '2026-12-24',
            'vetId': 'dn-071',
            'vetName': 'Pet Health',
          }),
          HealthRecord.fromJson(const {
            'id': 'r2',
            'petId': 'milo',
            'type': 'checkup',
            'date': '2026-12-23',
            'vetId': 'dn-072',
          }),
        ],
      ),
      vets: _VetApi(),
    );

    expect(find.text('Pet Health', skipOffstage: false), findsOneWidget);
    expect(find.textContaining('dn-07', skipOffstage: false), findsNothing);
  });
}

Future<void> _typeClinic(WidgetTester tester, String name) async {
  await tester.ensureVisible(find.byKey(_clinicInput));
  await tester.enterText(find.byKey(_clinicInput), name);
  await tester.pump(const Duration(milliseconds: 400));
  await tester.pumpAndSettle();
}

Future<void> _save(WidgetTester tester) async {
  await tester.tap(find.byKey(const Key('add-health-save-button')));
  await tester.pump();
  await tester.pump();
}

Future<void> _pumpForm(
  WidgetTester tester, {
  required _HealthApi health,
  required _VetApi vets,
}) => _pump(
  tester,
  const AddHealthEventScreen(initialPetId: 'milo'),
  health: health,
  vets: vets,
);

Future<void> _pump(
  WidgetTester tester,
  Widget screen, {
  required _HealthApi health,
  required _VetApi vets,
}) async {
  await setTestViewport(tester, size: const Size(390, 1400));
  await tester.pumpWidget(
    ProviderScope(
      retry: (_, _) => null,
      overrides: [
        petBackendListProvider.overrideWith(
          (ref) async => const [
            PetProfile(
              id: 'milo',
              name: 'Milo',
              species: 'dog',
              breed: 'Poodle',
              gender: 'male',
              healthStatus: 'healthy',
            ),
          ],
        ),
        healthRecordApiProvider.overrideWithValue(health),
        healthRecordAccessTokenProvider.overrideWith((ref) async => 'token'),
        vetApiProvider.overrideWithValue(vets),
        upcomingRemindersProvider.overrideWith((ref) async => const []),
      ],
      child: MaterialApp(theme: AppTheme.light(), home: screen),
    ),
  );
  await tester.pumpAndSettle();
}

class _HealthApi extends HealthRecordApi {
  _HealthApi({this.records = const []}) : super(Dio());

  final List<HealthRecord> records;
  CreateHealthRecordInput? input;

  @override
  Future<HealthRecord> createRecord(
    String petId,
    CreateHealthRecordInput input, {
    required String accessToken,
  }) async {
    this.input = input;
    // Stay on the form: these tests look at what was sent.
    throw const HealthRecordApiException('Dừng ở đây');
  }

  @override
  Future<HealthRecordListResult> listRecords(
    HealthRecordListQuery query, {
    required String accessToken,
  }) async => HealthRecordListResult(
    items: records,
    total: records.length,
    limit: query.limit,
  );
}

class _VetApi extends VetApi {
  _VetApi({this.items = const [_petHealth], this.fails = false}) : super(Dio());

  final List<VetSummary> items;
  final bool fails;
  final keywords = <String>[];

  @override
  Future<VetSearchResult> search(VetSearchRequest request) async {
    keywords.add(request.keyword);
    if (fails) throw const VetApiException('Mất kết nối');
    return VetSearchResult(items: items, total: items.length, limit: 5);
  }
}

const _petHealth = VetSummary(
  id: 'dn-071',
  name: 'Pet Health',
  city: 'Đà Nẵng',
  district: 'Hải Châu',
  address: '1 Trần Phú',
  phone: '',
  services: [],
  seedRank: 1,
  reviewCount: 0,
  readyForMap: true,
);
