import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/health/application/health_record_providers.dart';
import 'package:pawmate_mobile/features/health/presentation/health_timeline_screen.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/pets/presentation/pet_list_screen.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_providers.dart';
import 'package:pawmate_mobile/features/reminders/domain/reminder.dart';

import '../../test_support/ui_test_helpers.dart';

final _now = DateTime(2026, 12, 25, 9);

void main() {
  setUpAll(loadPawMateTestFonts);

  testWidgets('BUG-026 the card ignores reminders of another pet', (
    tester,
  ) async {
    await _pumpHealth(tester, [
      _reminder(petId: 'kem', title: 'Cắt móng', dueAt: DateTime(2026, 12, 26)),
    ]);

    expect(find.text('Chưa có lịch nhắc sắp tới'), findsOneWidget);
    expect(find.textContaining('Cắt móng'), findsNothing);
  });

  testWidgets('BUG-026 the card opens the calendar of the same pet', (
    tester,
  ) async {
    final router = await _pumpHealth(tester, [
      _reminder(
        petId: 'mochi',
        title: 'Tái khám',
        dueAt: DateTime(2026, 11, 30, 8),
      ),
    ]);
    await tester.tap(find.byKey(const Key('health-reminder-hero')));
    await tester.pumpAndSettle();

    expect(
      find.text('health/reminders?petId=mochi&month=2026-11'),
      findsOneWidget,
    );
    router.dispose();
  });

  testWidgets('BUG-070 the health card says a reminder is overdue', (
    tester,
  ) async {
    await _pumpHealth(tester, [
      _reminder(
        petId: 'mochi',
        title: 'Tái khám',
        dueAt: DateTime(2026, 12, 24, 8),
      ),
    ]);

    expect(find.text('LỊCH TRỄ HẠN'), findsOneWidget);
    expect(find.text('Tái khám - Hôm qua, 08:00'), findsOneWidget);
  });

  testWidgets('BUG-070 the home card says a reminder is overdue', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authSessionSnapshotProvider.overrideWithValue(const AsyncData(null)),
          petBackendListProvider.overrideWith((ref) async => _pets),
          upcomingRemindersProvider.overrideWith(
            (ref) async => [
              _reminder(
                petId: 'mochi',
                title: 'Tái khám',
                dueAt: DateTime(2026, 12, 25, 8),
              ),
            ],
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light(),
          home: PetHomeScreen(now: _now),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Tái khám'), findsOneWidget);
    expect(find.text('Trễ hạn • Hôm nay, 08:00'), findsOneWidget);
  });
}

Future<GoRouter> _pumpHealth(
  WidgetTester tester,
  List<Reminder> reminders,
) async {
  await setTestViewport(tester, size: const Size(390, 844));
  final router = GoRouter(
    initialLocation: '/health',
    routes: [
      GoRoute(
        path: '/health',
        builder: (_, _) => HealthTimelineScreen(now: () => _now),
      ),
      GoRoute(
        path: '/health/reminders',
        builder: (_, state) =>
            Scaffold(body: Text(state.uri.toString().substring(1))),
      ),
    ],
  );
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        petBackendListProvider.overrideWith((ref) async => _pets),
        healthRecordAccessTokenProvider.overrideWith((ref) async => null),
        upcomingRemindersProvider.overrideWith((ref) async => reminders),
      ],
      child: MaterialApp.router(theme: AppTheme.light(), routerConfig: router),
    ),
  );
  await tester.pumpAndSettle();
  return router;
}

final _pets = [
  for (final (id, name) in [('mochi', 'Mochi'), ('kem', 'Kem')])
    PetProfile(
      id: id,
      name: name,
      species: 'dog',
      breed: 'Chó ta',
      gender: 'male',
      dateOfBirth: DateTime(2022, 4, 12),
      weightKg: 12.4,
      healthStatus: 'healthy',
    ),
];

Reminder _reminder({
  required String petId,
  required String title,
  required DateTime dueAt,
}) => Reminder(
  id: 'reminder-$petId',
  petId: petId,
  title: title,
  reminderAt: dueAt,
  nextTriggerAt: dueAt,
  repeatRule: ReminderRepeatRule.none,
  timezone: 'Asia/Ho_Chi_Minh',
  status: ReminderStatus.scheduled,
  createdAt: '',
  updatedAt: '',
);
