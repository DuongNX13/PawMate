import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/health_hub/presentation/health_hub_screen.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/pets/presentation/widgets/pet_avatar_media.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_providers.dart';
import 'package:pawmate_mobile/features/reminders/domain/reminder.dart';

import '../../test_support/ui_test_helpers.dart';

// D123-IOS-UI-009: Figma v0.34 P2-13 (590:15688) uses a mint hero card with
// pet avatar, status chip and cream metric tiles, tinted tool tiles and a
// dated reminder card. The health score badge is not shown (no real data).
final _due = DateTime(2026, 11, 25, 9, 30);

Future<void> _pump(
  WidgetTester t, {
  List<Reminder> reminders = const [],
  PetProfile pet = _mochi,
}) async {
  await setTestViewport(t, size: const Size(430, 932));
  await t.pumpWidget(
    ProviderScope(
      overrides: [
        petListProvider.overrideWith(() => _Pets(pet)),
        upcomingRemindersProvider.overrideWith((ref) async => reminders),
      ],
      child: MaterialApp(
        theme: AppTheme.light(),
        home: const HealthHubScreen(),
      ),
    ),
  );
  await t.pumpAndSettle();
}

void main() {
  setUpAll(loadPawMateTestFonts);

  testWidgets('hero card is mint with avatar, chip and metric values', (
    t,
  ) async {
    await _pump(t);
    final hero = t.widget<Container>(find.byKey(const Key('health-hub-hero')));
    expect((hero.decoration! as BoxDecoration).color, const Color(0xFFE5F4EA));
    expect(find.byKey(const Key('health-hub-pet-avatar')), findsOneWidget);
    expect(find.text('KHỎE MẠNH'), findsOneWidget);
    expect(find.textContaining('12,4', findRichText: true), findsOneWidget);
    expect(find.textContaining('92'), findsNothing);
    expectNoFlutterOverflow(t);
  });

  for (final (status, label) in const [
    ('monitoring', 'Cần theo dõi'),
    ('chronic', 'Bệnh mạn tính'),
    ('recovery', 'Đang hồi phục'),
    ('unknown', 'Chưa rõ'),
  ]) {
    testWidgets('hero chip shows the real status $status', (t) async {
      final semantics = t.ensureSemantics();
      await _pump(t, pet: _mochi.copyWith(healthStatus: status));
      expect(find.text('KHỎE MẠNH'), findsNothing);
      expect(find.text(label.toUpperCase()), findsOneWidget);
      expect(
        find.bySemanticsLabel(RegExp('Tình trạng sức khỏe: $label')),
        findsOneWidget,
      );
      expectNoFlutterOverflow(t);
      semantics.dispose();
    });
  }

  for (final photo in const [
    null,
    'assets/images/pets/home_adoption_golden.png',
  ]) {
    testWidgets('both avatars use the pet photo $photo', (t) async {
      await _pump(t, pet: _mochi.copyWith(avatarPath: photo));
      expect(
        find.byWidgetPredicate((w) => w is PetAvatarMedia && w.source == photo),
        findsNWidgets(2),
      );
      expect(
        find.image(
          const AssetImage('assets/images/pets/home_adoption_golden.png'),
        ),
        photo == null ? findsNothing : findsNWidgets(2),
      );
    });
  }

  testWidgets('BUG-026 the reminder card ignores other pets', (t) async {
    await _pump(
      t,
      reminders: [_reminder(petId: 'other', at: _due)],
    );
    expect(find.text('Lịch chăm sóc sắp tới'), findsOneWidget);
    expect(find.text('Tiêm phòng dại'), findsNothing);
  });

  testWidgets('BUG-070 the reminder card says it is overdue', (t) async {
    final late = DateTime.now().subtract(const Duration(days: 2));
    await _pump(
      t,
      reminders: [_reminder(petId: 'pet-mochi', at: late)],
    );
    expect(find.textContaining('Trễ hạn • '), findsOneWidget);
  });

  testWidgets('tool tiles have filled icon squares', (t) async {
    await _pump(t);
    expect(find.byKey(const Key('health-hub-tool-icon')), findsNWidgets(4));
  });

  testWidgets('reminder card shows the due date block and time', (t) async {
    await _pump(
      t,
      reminders: [
        Reminder(
          id: 'r1',
          petId: 'pet-mochi',
          title: 'Tiêm phòng dại',
          note: 'PetCare Elite Q7',
          reminderAt: _due,
          repeatRule: ReminderRepeatRule.none,
          timezone: 'Asia/Ho_Chi_Minh',
          status: ReminderStatus.scheduled,
          createdAt: '2026-11-24T00:00:00Z',
          updatedAt: '2026-11-24T00:00:00Z',
        ),
      ],
    );
    expect(find.byKey(const Key('health-hub-reminder-date')), findsOneWidget);
    expect(find.text('25'), findsOneWidget);
    expect(find.text('Tiêm phòng dại'), findsOneWidget);
    expect(find.textContaining('09:30'), findsOneWidget);
  });
}

Reminder _reminder({required String petId, required DateTime at}) => Reminder(
  id: 'r-$petId',
  petId: petId,
  title: 'Tiêm phòng dại',
  reminderAt: at,
  repeatRule: ReminderRepeatRule.none,
  timezone: 'Asia/Ho_Chi_Minh',
  status: ReminderStatus.scheduled,
  createdAt: '',
  updatedAt: '',
);

const _mochi = PetProfile(
  id: 'pet-mochi',
  name: 'Mochi',
  species: 'dog',
  breed: 'Golden Retriever',
  gender: 'female',
  weightKg: 12.4,
  healthStatus: 'healthy',
);

class _Pets extends PetListNotifier {
  _Pets(this.pet);

  final PetProfile pet;

  @override
  List<PetProfile> build() => [pet];
}
