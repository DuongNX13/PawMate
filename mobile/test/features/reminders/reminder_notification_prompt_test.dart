import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/notifications/data/device_notification_settings.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/reminders/presentation/reminder_calendar_screen.dart';

import '../../test_support/ui_test_helpers.dart';

final _prompt = find.byKey(const ValueKey('reminder-notification-prompt'));

void main() {
  setUpAll(loadPawMateTestFonts);

  testWidgets('BUG-071 no prompt when the phone allows notifications', (
    tester,
  ) async {
    await _pump(tester, _FakeSettings(enabled: true));

    expect(_prompt, findsNothing);
  });

  testWidgets('BUG-071 the button opens the phone settings', (tester) async {
    final settings = _FakeSettings(enabled: false);
    await _pump(tester, settings);
    expect(_prompt, findsOneWidget);

    await tester.tap(find.text('BẬT'));
    await tester.pumpAndSettle();
    expect(settings.openCalls, 1);

    settings.enabled = true;
    for (final state in [
      AppLifecycleState.inactive,
      AppLifecycleState.hidden,
      AppLifecycleState.paused,
      AppLifecycleState.hidden,
      AppLifecycleState.inactive,
      AppLifecycleState.resumed,
    ]) {
      tester.binding.handleAppLifecycleStateChanged(state);
    }
    await tester.pumpAndSettle();
    expect(_prompt, findsNothing);
  });

  testWidgets('BUG-071 says how to turn it on when settings do not open', (
    tester,
  ) async {
    await _pump(tester, _FakeSettings(enabled: false, failsToOpen: true));

    await tester.tap(find.text('BẬT'));
    await tester.pump();

    expect(
      find.text('Hãy mở Cài đặt của điện thoại để bật thông báo cho PawMate.'),
      findsOneWidget,
    );
  });
}

Future<void> _pump(WidgetTester tester, _FakeSettings settings) async {
  await setTestViewport(tester, size: const Size(390, 844));
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        petBackendListProvider.overrideWith((ref) async => const []),
        deviceNotificationSettingsProvider.overrideWithValue(settings),
      ],
      child: MaterialApp(
        theme: AppTheme.light(),
        home: const ReminderCalendarScreen(),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

class _FakeSettings implements DeviceNotificationSettings {
  _FakeSettings({required this.enabled, this.failsToOpen = false});

  bool enabled;
  final bool failsToOpen;
  int openCalls = 0;

  @override
  Future<bool> isEnabled() async => enabled;

  @override
  Future<void> open() async {
    openCalls += 1;
    if (failsToOpen) throw StateError('no settings');
  }
}
