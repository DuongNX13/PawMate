import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/application/auth_session_coordinator.dart';
import '../data/notification_api.dart';
import '../domain/pawmate_notification.dart';

final notificationDueSyncTimeoutProvider = Provider<Duration>((ref) {
  return const Duration(seconds: 6);
});

final notificationAccessTokenProvider = authAccessTokenProvider;

final notificationListProvider = FutureProvider<NotificationListResult>((
  ref,
) async {
  final accessToken = await ref.watch(notificationAccessTokenProvider.future);
  if (accessToken == null) {
    throw const NotificationApiException(
      'Bạn cần đăng nhập để xem thông báo.',
      code: 'AUTH_REQUIRED',
      statusCode: 401,
    );
  }

  final api = ref.watch(notificationApiProvider);
  final dueSyncTimeout = ref.watch(notificationDueSyncTimeoutProvider);
  try {
    await api
        .processDueReminders(accessToken: accessToken)
        .timeout(dueSyncTimeout);
  } on Object {
    // Keep the notification center usable even if due-reminder sync is slow.
  }
  final result = await api.listNotifications(accessToken: accessToken);
  if (ref.mounted) ref.invalidate(notificationUnreadCountProvider);
  return result;
});

/// Asked on its own so that showing a dot never loads the list or announces
/// due reminders. Loading the list refreshes it.
final notificationUnreadCountProvider = FutureProvider<int>((ref) async {
  final accessToken = await ref.watch(notificationAccessTokenProvider.future);
  if (accessToken == null) return 0;

  final result = await ref
      .watch(notificationApiProvider)
      .listNotifications(accessToken: accessToken, limit: 1, unreadOnly: true);
  return result.unreadCount;
}, retry: (_, _) => null);
