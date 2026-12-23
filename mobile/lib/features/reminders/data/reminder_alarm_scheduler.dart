import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:timezone/timezone.dart' as tz;

import '../domain/reminder_alarm.dart';

abstract interface class ReminderAlarmScheduler {
  /// Makes [alarms] the only reminders this phone will announce.
  Future<void> replaceAll(List<ReminderAlarm> alarms);
}

final reminderAlarmSchedulerProvider = Provider<ReminderAlarmScheduler>(
  (ref) => LocalReminderAlarmScheduler(FlutterLocalNotificationsPlugin()),
);

class LocalReminderAlarmScheduler implements ReminderAlarmScheduler {
  LocalReminderAlarmScheduler(this._plugin);

  static const _details = NotificationDetails(
    android: AndroidNotificationDetails(
      'reminders',
      'Lịch nhắc',
      channelDescription: 'Báo khi tới giờ của một lịch nhắc.',
      importance: Importance.high,
      priority: Priority.high,
      category: AndroidNotificationCategory.reminder,
    ),
    iOS: DarwinNotificationDetails(),
  );

  final FlutterLocalNotificationsPlugin _plugin;
  Future<void> _lastRun = Future.value();
  bool _isReady = false;

  @override
  Future<void> replaceAll(List<ReminderAlarm> alarms) {
    // One at a time: two runs together could leave alarms of the older list.
    final run = _lastRun.then((_) => _replaceAll(alarms));
    _lastRun = run.then((_) {}, onError: (_) {});
    return run;
  }

  Future<void> _replaceAll(List<ReminderAlarm> alarms) async {
    if (defaultTargetPlatform != TargetPlatform.android &&
        defaultTargetPlatform != TargetPlatform.iOS) {
      return;
    }
    if (!_isReady) {
      await _plugin.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings('ic_notification'),
          iOS: DarwinInitializationSettings(
            requestAlertPermission: false,
            requestBadgePermission: false,
            requestSoundPermission: false,
          ),
        ),
      );
      _isReady = true;
    }

    await _plugin.cancelAllPendingNotifications();
    if (alarms.isEmpty) return;
    final ids = reminderAlarmIds(alarms);
    for (final (index, alarm) in alarms.indexed) {
      await _plugin.zonedSchedule(
        id: ids[index],
        title: alarm.title,
        body: alarm.body,
        scheduledDate: tz.TZDateTime.from(alarm.at, tz.UTC),
        notificationDetails: _details,
        // Exact alarms need a permission Google Play reserves for clock apps.
        androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
      );
    }
    // Asked only once there is a reminder to announce.
    await _plugin
        .resolvePlatformSpecificImplementation<
          AndroidFlutterLocalNotificationsPlugin
        >()
        ?.requestNotificationsPermission();
    await _plugin
        .resolvePlatformSpecificImplementation<
          IOSFlutterLocalNotificationsPlugin
        >()
        ?.requestPermissions(alert: true, sound: true);
  }
}
