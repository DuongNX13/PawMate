import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/application/auth_session_coordinator.dart';
import '../../pets/application/pet_list_provider.dart';
import '../data/reminder_api.dart';
import '../domain/reminder.dart';

/// The most the backend returns at once.
const _remindersPerPet = 50;

final reminderAccessTokenProvider = authAccessTokenProvider;

final reminderListProvider =
    FutureProvider.family<ReminderListResult, ReminderListQuery>((
      ref,
      query,
    ) async {
      final accessToken = await ref.watch(reminderAccessTokenProvider.future);
      if (accessToken == null) {
        throw const ReminderApiException(
          'Bạn cần đăng nhập để đồng bộ lịch nhắc.',
          code: 'AUTH_REQUIRED',
          statusCode: 401,
        );
      }

      return ref
          .watch(reminderApiProvider)
          .listReminders(query, accessToken: accessToken);
    });

/// Open reminders of the coming week and every overdue one, earliest first.
final upcomingRemindersProvider = FutureProvider<List<Reminder>>((ref) async {
  final accessToken = await ref.watch(reminderAccessTokenProvider.future);
  if (accessToken == null) {
    return const [];
  }

  final pets = await ref.watch(petBackendListProvider.future);
  final sevenDaysLater = DateTime.now().add(const Duration(days: 7));
  final lists = await Future.wait(
    pets.map(
      (pet) => ref
          .watch(reminderApiProvider)
          .listReminders(
            ReminderListQuery(
              petId: pet.id,
              to: sevenDaysLater,
              limit: _remindersPerPet,
            ),
            accessToken: accessToken,
          ),
    ),
  );
  return lists.expand((result) => result.items).toList()
    ..sort((left, right) => left.dueAt.compareTo(right.dueAt));
});
