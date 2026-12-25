import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/preferences/application/preference_providers.dart';
import 'package:pawmate_mobile/features/preferences/data/preference_api.dart';
import 'package:pawmate_mobile/features/preferences/domain/preference_models.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_alarm_sync.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_providers.dart';
import 'package:pawmate_mobile/features/reminders/data/reminder_alarm_scheduler.dart';
import 'package:pawmate_mobile/features/reminders/data/reminder_api.dart';
import 'package:pawmate_mobile/features/reminders/domain/reminder.dart';
import 'package:pawmate_mobile/features/reminders/domain/reminder_alarm.dart';

void main() {
  final now = DateTime(2026, 12, 23, 12);

  List<DateTime> times(List<Reminder> reminders) => planReminderAlarms(
    reminders,
    petNames: const {'pet': 'Mochi'},
    now: now,
  ).map((alarm) => alarm.at).toList();

  group('planReminderAlarms', () {
    test('announces a one-time reminder once, with the pet name', () {
      final alarm = planReminderAlarms(
        [_reminder(at: DateTime(2027, 6, 1, 8))],
        petNames: const {'pet': 'Mochi'},
        now: now,
      ).single;

      expect(alarm.at, DateTime(2027, 6, 1, 8));
      expect(alarm.title, 'Đến giờ: Tiêm phòng');
      expect(alarm.body, 'Lịch nhắc cho Mochi');
    });

    test('leaves out past, announced and finished reminders', () {
      expect(
        times([
          _reminder(at: DateTime(2026, 12, 23, 11)),
          _reminder(at: DateTime(2026, 12, 24, 8), status: ReminderStatus.done),
          _reminder(at: DateTime(2026, 12, 24, 8), status: ReminderStatus.sent),
        ]),
        isEmpty,
      );
    });

    test('repeats every day for the next 30 days', () {
      final result = times([
        _reminder(
          at: DateTime(2026, 12, 20, 8),
          next: DateTime(2026, 12, 24, 8),
          repeat: ReminderRepeatRule.daily,
        ),
      ]);

      expect(result.first, DateTime(2026, 12, 24, 8));
      expect(result[1], DateTime(2026, 12, 25, 8));
      expect(result.last, DateTime(2027, 1, 22, 8));
      expect(result, hasLength(30));
    });

    test('continues a daily reminder whose last time was missed', () {
      expect(
        times([
          _reminder(
            at: DateTime(2026, 12, 20, 8),
            next: DateTime(2026, 12, 22, 8),
            repeat: ReminderRepeatRule.daily,
          ),
        ]).first,
        DateTime(2026, 12, 24, 8),
      );
    });

    test('returns to the usual hour after a snooze', () {
      expect(
        times([
          _reminder(
            at: DateTime(2026, 12, 23, 8),
            next: DateTime(2026, 12, 23, 13),
            repeat: ReminderRepeatRule.weekly,
          ),
        ]).take(2),
        [DateTime(2026, 12, 23, 13), DateTime(2026, 12, 30, 8)],
      );
    });

    test('uses the last day of a short month', () {
      expect(
        planReminderAlarms(
          [
            _reminder(
              at: DateTime(2027, 1, 31, 8),
              repeat: ReminderRepeatRule.monthly,
            ),
          ],
          petNames: const {},
          now: DateTime(2027, 1, 31, 9),
        ).single.at,
        DateTime(2027, 2, 28, 8),
      );
    });

    test('keeps the soonest alarms within what iOS allows', () {
      final result = times([
        for (var hour = 0; hour < 5; hour++)
          _reminder(
            at: DateTime(2026, 12, 24, hour),
            repeat: ReminderRepeatRule.daily,
          ),
      ]);

      expect(result, hasLength(maxReminderAlarms));
      expect(result, [...result]..sort());
    });
  });

  test('gives each alarm its own number that never changes', () {
    final at = DateTime(2027, 1, 1, 8);
    final alarms = [
      for (final title in ['A', 'B'])
        ReminderAlarm(at: at, title: title, body: ''),
      ReminderAlarm(at: DateTime(2027, 1, 2, 8), title: 'C', body: ''),
    ];

    final ids = reminderAlarmIds(alarms);

    expect(ids.toSet(), hasLength(3));
    expect(ids.first, at.millisecondsSinceEpoch ~/ 1000);
  });

  group('reminderAlarmSyncProvider', () {
    test('schedules every reminder and clears them after sign-out', () async {
      final scheduler = _FakeScheduler();
      var token = 'token' as String?;
      final container = _container(
        scheduler,
        readToken: () => token,
        api: _FakeApi([
          _reminder(at: DateTime.now().add(const Duration(days: 20))),
        ]),
      );
      final subscription = container.listen(
        reminderAlarmSyncProvider,
        (_, _) {},
      );
      addTearDown(subscription.close);

      await container.read(reminderAlarmSyncProvider.future);
      expect(scheduler.scheduled.single.title, 'Đến giờ: Tiêm phòng');

      token = null;
      container.invalidate(reminderAccessTokenProvider);
      await container.read(reminderAlarmSyncProvider.future);
      expect(scheduler.scheduled, isEmpty);
    });

    test('BUG-045 clears the alarms when health reminders are off', () async {
      final scheduler = _FakeScheduler()
        ..scheduled = [
          ReminderAlarm(at: DateTime(2027), title: 'Cũ', body: 'Cũ'),
        ];
      final preferences = _FakePreferences(healthReminders: false);
      final container = _container(
        scheduler,
        readToken: () => 'token',
        api: _FakeApi([
          _reminder(at: DateTime.now().add(const Duration(days: 20))),
        ]),
        preferences: preferences,
      );
      final subscription = container.listen(
        reminderAlarmSyncProvider,
        (_, _) {},
      );
      addTearDown(subscription.close);

      await container.read(reminderAlarmSyncProvider.future);
      expect(scheduler.scheduled, isEmpty);

      final notifier = container.read(notificationPreferencesProvider.notifier);
      final current = await container.read(
        notificationPreferencesProvider.future,
      );
      await notifier.save(current.copyWith(healthReminders: true));
      await pumpEventQueue();
      await container.read(reminderAlarmSyncProvider.future);
      expect(scheduler.scheduled, hasLength(1));
    });

    test('keeps the alarms when the server cannot be reached', () async {
      final scheduler = _FakeScheduler()
        ..scheduled = [
          ReminderAlarm(at: DateTime(2027), title: 'Cũ', body: 'Cũ'),
        ];
      final container = _container(
        scheduler,
        readToken: () => 'token',
        api: _FakeApi(null),
      );
      final subscription = container.listen(
        reminderAlarmSyncProvider,
        (_, _) {},
        onError: (_, _) {},
      );
      addTearDown(subscription.close);

      await expectLater(
        container.read(reminderAlarmSyncProvider.future),
        throwsA(isA<ReminderApiException>()),
      );
      expect(scheduler.scheduled.single.title, 'Cũ');
    });
  });
}

ProviderContainer _container(
  ReminderAlarmScheduler scheduler, {
  required String? Function() readToken,
  required ReminderApi api,
  PreferenceSource? preferences,
}) {
  final container = ProviderContainer(
    retry: (_, _) => null,
    overrides: [
      reminderAccessTokenProvider.overrideWith((ref) async => readToken()),
      reminderApiProvider.overrideWithValue(api),
      preferenceSourceProvider.overrideWithValue(
        preferences ?? _FakePreferences(),
      ),
      reminderAlarmSchedulerProvider.overrideWithValue(scheduler),
      petBackendListProvider.overrideWith((ref) async => [_pet()]),
    ],
  );
  addTearDown(container.dispose);
  return container;
}

Reminder _reminder({
  required DateTime at,
  DateTime? next,
  ReminderRepeatRule repeat = ReminderRepeatRule.none,
  ReminderStatus status = ReminderStatus.scheduled,
}) => Reminder(
  id: 'reminder',
  petId: 'pet',
  title: 'Tiêm phòng',
  reminderAt: at,
  nextTriggerAt: next ?? at,
  repeatRule: repeat,
  timezone: 'Asia/Bangkok',
  status: status,
  createdAt: '',
  updatedAt: '',
);

PetProfile _pet() => PetProfile(
  id: 'pet',
  name: 'Mochi',
  species: 'dog',
  breed: 'Ta',
  gender: 'male',
  dateOfBirth: DateTime(2022),
  weightKg: 9,
  healthStatus: 'healthy',
);

class _FakeScheduler implements ReminderAlarmScheduler {
  List<ReminderAlarm> scheduled = [];

  @override
  Future<void> replaceAll(List<ReminderAlarm> alarms) async =>
      scheduled = alarms;
}

class _FakePreferences extends Fake implements PreferenceSource {
  _FakePreferences({bool healthReminders = true})
    : _saved = NotificationPreferences(
        userId: 'owner',
        version: 1,
        nearbyLostCases: true,
        chatMessages: true,
        adoptionUpdates: true,
        healthReminders: healthReminders,
        quietHoursEnabled: false,
        updatedAt: DateTime(2026),
      );

  NotificationPreferences _saved;

  @override
  Future<NotificationPreferences> getNotificationPreferences({
    required String accessToken,
  }) async => _saved;

  @override
  Future<NotificationPreferences> updateNotificationPreferences(
    NotificationPreferences preferences, {
    required String accessToken,
  }) async => _saved = preferences;
}

class _FakeApi extends ReminderApi {
  _FakeApi(this.reminders) : super(Dio());

  final List<Reminder>? reminders;

  @override
  Future<ReminderListResult> listReminders(
    ReminderListQuery query, {
    required String accessToken,
  }) async {
    final items = reminders;
    if (items == null) throw const ReminderApiException('offline');
    return ReminderListResult(items: items, total: items.length, limit: 50);
  }
}
