import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../pets/application/pet_list_provider.dart';
import '../../preferences/application/preference_providers.dart';
import '../data/reminder_alarm_scheduler.dart';
import '../data/reminder_api.dart';
import '../domain/reminder.dart';
import '../domain/reminder_alarm.dart';
import 'reminder_providers.dart';

const _remindersPerPet = 50;

/// Copies the account's reminders to the phone, which announces them even when
/// the app is closed or offline. A failed load keeps the previous alarms.
final reminderAlarmSyncProvider = FutureProvider<void>((ref) async {
  final scheduler = ref.watch(reminderAlarmSchedulerProvider);
  final accessToken = await ref.watch(reminderAccessTokenProvider.future);
  if (accessToken == null) {
    return scheduler.replaceAll(const []);
  }

  final wantsReminders = await ref.watch(
    notificationPreferencesProvider.selectAsync(
      (preferences) => preferences.healthReminders,
    ),
  );
  if (!ref.mounted) return;
  if (!wantsReminders) {
    return scheduler.replaceAll(const []);
  }

  // Every screen that changes a reminder refreshes this list.
  ref.watch(upcomingRemindersProvider);
  final api = ref.watch(reminderApiProvider);
  final pets = await ref.watch(petBackendListProvider.future);
  final lists = await Future.wait(
    pets.map(
      (pet) => api.listReminders(
        ReminderListQuery(petId: pet.id, limit: _remindersPerPet),
        accessToken: accessToken,
      ),
    ),
  );
  if (!ref.mounted) return;
  await scheduler.replaceAll(
    planReminderAlarms(
      lists.expand((list) => list.items).toList(),
      petNames: {for (final pet in pets) pet.id: pet.name},
      now: DateTime.now(),
    ),
  );
});
