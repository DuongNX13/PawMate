import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/pets/application/home_highlights_provider.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/pets/presentation/home_greeting.dart';
import 'package:pawmate_mobile/features/pets/presentation/pet_list_screen.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_providers.dart';
import 'package:pawmate_mobile/features/reminders/domain/reminder.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_case_models.dart';
import 'package:pawmate_mobile/features/vets/domain/vet_models.dart';

import '../../test_support/ui_test_helpers.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('homeGreeting', () {
    test('follows the time of day', () {
      expect(homeGreeting(DateTime(2026, 12, 2, 7)), 'Chào buổi sáng');
      expect(homeGreeting(DateTime(2026, 12, 2, 11, 30)), 'Chào buổi trưa');
      expect(homeGreeting(DateTime(2026, 12, 2, 15)), 'Chào buổi chiều');
      expect(homeGreeting(DateTime(2026, 12, 2, 20)), 'Chào buổi tối');
      expect(homeGreeting(DateTime(2026, 12, 2, 2)), 'Chào buổi tối');
    });
  });

  group('PetHomeScreen', () {
    testWidgets('hides the emergency banner when no rescue case is open', (
      tester,
    ) async {
      await _pumpHome(tester, rescueAlert: null, vet: _vet);

      expect(find.byKey(const Key('home-rescue-alert-card')), findsNothing);
      expect(find.textContaining('Poodle trắng'), findsNothing);
    });

    testWidgets('shows the newest missing rescue case from the API', (
      tester,
    ) async {
      await _pumpHome(tester, rescueAlert: _rescueCase, vet: _vet);

      expect(find.byKey(const Key('home-rescue-alert-card')), findsOneWidget);
      expect(
        find.text('Mất Bông (Mèo mướp xám) tại Phường 7, Quận 3'),
        findsOneWidget,
      );
      expect(find.textContaining('Tân Quý'), findsNothing);
    });

    testWidgets('clinic card shows a real clinic without claiming nearness', (
      tester,
    ) async {
      await _pumpHome(tester, rescueAlert: null, vet: _vet);

      expect(find.text('Thú Y Sài Gòn Pet'), findsOneWidget);
      expect(find.text('★ 4,6 · 12 đánh giá'), findsOneWidget);
      expect(find.textContaining('PetHome Q7'), findsNothing);
      expect(find.text('Google'), findsNothing);
      expect(find.textContaining('GẦN BẠN'), findsNothing);
      expect(find.text('Gọi ngay'), findsOneWidget);
      expectNoFlutterOverflow(tester);
    });

    testWidgets('clinic card falls back to the map when no clinic loads', (
      tester,
    ) async {
      await _pumpHome(tester, rescueAlert: null, vet: null);

      expect(find.text('Gọi ngay'), findsNothing);
      expect(find.text('Mở bản đồ'), findsOneWidget);
      expect(find.textContaining('PetHome Q7'), findsNothing);
      expectNoFlutterOverflow(tester);
    });

    testWidgets('greets by time of day', (tester) async {
      await _pumpHome(
        tester,
        rescueAlert: null,
        vet: _vet,
        now: DateTime(2026, 12, 2, 20),
      );

      expect(find.text('Chào buổi tối, Nam!'), findsOneWidget);
      expect(find.textContaining('Chào buổi sáng'), findsNothing);
    });
  });

  group('PetListScreen', () {
    testWidgets('greets the signed-in owner, not a fixed name', (tester) async {
      await _pumpList(
        tester,
        session: _sessionNamed('Trần Thị Lan'),
        reminders: const [],
      );

      expect(find.text('Chào buổi tối, Lan!'), findsOneWidget);
      expect(find.textContaining('Nam!'), findsNothing);
    });

    testWidgets('shows the next reminder instead of a fixed appointment', (
      tester,
    ) async {
      await _pumpList(tester, session: _session, reminders: [_reminder]);

      expect(find.text('Lịch hẹn: 20/05'), findsNothing);
      expect(find.text('Lịch nhắc: 05/12'), findsOneWidget);
    });

    testWidgets('does not claim vaccination for a healthy pet', (tester) async {
      await _pumpList(tester, session: _session, reminders: const []);

      expect(find.text('Đã tiêm phòng'), findsNothing);
      expect(find.textContaining('Lịch nhắc:'), findsNothing);
    });
  });
}

Future<void> _pumpHome(
  WidgetTester tester, {
  required RescueCaseSummary? rescueAlert,
  required VetSummary? vet,
  DateTime? now,
}) async {
  await setTestViewport(tester, size: const Size(390, 844));
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        authSessionSnapshotProvider.overrideWithValue(
          const AsyncValue<AuthSession?>.data(_session),
        ),
        petBackendListProvider.overrideWithValue(
          AsyncValue<List<PetProfile>>.data(_pets),
        ),
        upcomingRemindersProvider.overrideWithValue(
          const AsyncValue<List<Reminder>>.data([]),
        ),
        homeRescueAlertProvider.overrideWithValue(
          AsyncValue<RescueCaseSummary?>.data(rescueAlert),
        ),
        homeFeaturedVetProvider.overrideWithValue(
          AsyncValue<VetSummary?>.data(vet),
        ),
      ],
      child: MaterialApp(
        theme: AppTheme.light(),
        home: PetHomeScreen(now: now ?? DateTime(2026, 12, 2, 8)),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

Future<void> _pumpList(
  WidgetTester tester, {
  required AuthSession session,
  required List<Reminder> reminders,
}) async {
  await setTestViewport(tester, size: const Size(390, 844));
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        authSessionSnapshotProvider.overrideWithValue(
          AsyncValue<AuthSession?>.data(session),
        ),
        petBackendListProvider.overrideWithValue(
          AsyncValue<List<PetProfile>>.data(_pets),
        ),
        upcomingRemindersProvider.overrideWithValue(
          AsyncValue<List<Reminder>>.data(reminders),
        ),
      ],
      child: MaterialApp(
        theme: AppTheme.light(),
        home: PetListScreen(now: DateTime(2026, 12, 2, 21)),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

AuthSession _sessionNamed(String displayName) => AuthSession(
  user: AuthUser(
    id: 'owner-1',
    email: 'home-truth@pawmate.test',
    authProvider: 'email',
    emailVerified: true,
    displayName: displayName,
  ),
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  accessTokenExpiresAt: '2099-05-14T10:00:00.000Z',
  refreshTokenExpiresAt: '2099-06-14T10:00:00.000Z',
);

const _session = AuthSession(
  user: AuthUser(
    id: 'owner-1',
    email: 'home-truth@pawmate.test',
    authProvider: 'email',
    emailVerified: true,
    displayName: 'Nguyễn Văn Nam',
  ),
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  accessTokenExpiresAt: '2099-05-14T10:00:00.000Z',
  refreshTokenExpiresAt: '2099-06-14T10:00:00.000Z',
);

final _pets = <PetProfile>[
  PetProfile(
    id: 'mochi',
    name: 'Mochi',
    species: 'dog',
    breed: 'Golden Retriever',
    gender: 'male',
    dateOfBirth: DateTime(2022, 4, 12),
    weightKg: 12.4,
    healthStatus: 'healthy',
    avatarPath: 'assets/images/pets/p1_05_mochi.png',
    color: 'Vàng kem',
  ),
];

final _reminder = Reminder(
  id: 'reminder-truth',
  petId: 'mochi',
  title: 'Tiêm ngừa cho Mochi',
  reminderAt: DateTime(2026, 12, 5, 9, 30),
  repeatRule: ReminderRepeatRule.none,
  timezone: 'Asia/Bangkok',
  status: ReminderStatus.scheduled,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
);

const _vet = VetSummary(
  id: 'vet-saigon-pet',
  name: 'Thú Y Sài Gòn Pet',
  city: 'Hồ Chí Minh',
  district: 'Quận 3',
  address: '12 Võ Văn Tần',
  phone: '02838123456',
  services: ['Khám tổng quát'],
  seedRank: 1,
  averageRating: 4.6,
  reviewCount: 12,
  readyForMap: true,
);

final _rescueCase = RescueCaseSummary(
  caseId: 'case-1',
  petName: 'Bông',
  species: RescueSpecies.cat,
  status: RescueCaseStatus.missing,
  lostAt: DateTime.utc(2026, 12, 1, 10),
  publicLocation: const RescuePublicLocation(
    areaLabel: 'Phường 7, Quận 3',
    approximateLatitude: 10.78,
    approximateLongitude: 106.69,
    privacyRadiusMeters: 500,
  ),
  media: const [],
  commentCount: 0,
  createdAt: DateTime.utc(2026, 12, 1, 10),
  updatedAt: DateTime.utc(2026, 12, 1, 10),
  breedOrColor: 'Mèo mướp xám',
);
