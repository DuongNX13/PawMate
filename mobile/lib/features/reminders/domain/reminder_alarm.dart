import 'reminder.dart';

/// iOS keeps at most 64 pending notifications for one app.
const maxReminderAlarms = 60;

/// Repeating reminders are planned this far ahead, and again on each app start.
const _repeatHorizon = Duration(days: 30);

class ReminderAlarm {
  const ReminderAlarm({
    required this.at,
    required this.title,
    required this.body,
  });

  final DateTime at;
  final String title;
  final String body;
}

/// Numbers that stay the same between app starts, so that a new plan never
/// replaces a reminder that is already on the screen.
List<int> reminderAlarmIds(List<ReminderAlarm> alarms) {
  final used = <int>{};
  return [
    for (final alarm in alarms)
      () {
        var id = alarm.at.millisecondsSinceEpoch ~/ 1000;
        while (!used.add(id)) {
          id++;
        }
        return id;
      }(),
  ];
}

List<ReminderAlarm> planReminderAlarms(
  List<Reminder> reminders, {
  required Map<String, String> petNames,
  required DateTime now,
}) {
  final alarms = [
    for (final reminder in reminders)
      if (reminder.status == ReminderStatus.scheduled)
        for (final at in _occurrences(reminder, now))
          ReminderAlarm(
            at: at,
            title: 'Đến giờ: ${reminder.title}',
            body: 'Lịch nhắc cho ${petNames[reminder.petId] ?? 'thú cưng'}',
          ),
  ]..sort((left, right) => left.at.compareTo(right.at));
  return alarms.take(maxReminderAlarms).toList();
}

Iterable<DateTime> _occurrences(Reminder reminder, DateTime now) sync* {
  final next = reminder.dueAt;
  if (next.isAfter(now)) yield next;
  if (reminder.repeatRule == ReminderRepeatRule.none) return;

  final horizon = now.add(_repeatHorizon);
  // Counted from the original time, so a snooze does not shift the series.
  for (var count = 1; ; count++) {
    final at = _repetition(reminder, count);
    if (at.isAfter(horizon)) return;
    if (at.isAfter(now) && at.isAfter(next)) yield at;
  }
}

DateTime _repetition(Reminder reminder, int count) {
  final start = reminder.reminderAt;
  DateTime on(int month, int day) =>
      DateTime(start.year, month, day, start.hour, start.minute, start.second);

  switch (reminder.repeatRule) {
    case ReminderRepeatRule.none:
      return start;
    case ReminderRepeatRule.daily:
      return on(start.month, start.day + count);
    case ReminderRepeatRule.weekly:
      return on(start.month, start.day + 7 * count);
    case ReminderRepeatRule.monthly:
      final month = start.month + count;
      final lastDay = DateTime(start.year, month + 1, 0).day;
      return on(month, start.day < lastDay ? start.day : lastDay);
  }
}
