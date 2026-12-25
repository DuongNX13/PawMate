import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/app/theme/pawmate_scroll_behavior.dart';
import 'package:pawmate_mobile/features/notifications/application/notification_providers.dart';
import 'package:pawmate_mobile/features/notifications/data/notification_api.dart';
import 'package:pawmate_mobile/features/notifications/domain/pawmate_notification.dart';
import 'package:pawmate_mobile/features/notifications/presentation/notification_center_screen.dart';
import 'package:pawmate_mobile/features/preferences/application/preference_providers.dart';
import 'package:pawmate_mobile/features/preferences/domain/preference_models.dart';

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  Future<bool> prepareScreenshot() async {
    try {
      await binding.convertFlutterSurfaceToImage();
      return true;
    } on MissingPluginException catch (error) {
      debugPrint('ANDROID_SCREENSHOT_SKIPPED: $error');
      return false;
    }
  }

  testWidgets(
    'renders Day 15 notification at Android large text without overflow',
    (tester) async {
      final semantics = tester.ensureSemantics();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            notificationAccessTokenProvider.overrideWith(
              (ref) async => 'day15-test-token',
            ),
            notificationApiProvider.overrideWithValue(_FakeNotificationApi()),
            notificationPreferencesProvider.overrideWith(
              () => _FakePreferencesNotifier(_quietPrefs()),
            ),
          ],
          child: MaterialApp(
            debugShowCheckedModeBanner: false,
            theme: AppTheme.light(),
            scrollBehavior: const PawMateScrollBehavior(),
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(
                context,
              ).copyWith(textScaler: TextScaler.linear(2)),
              child: child ?? const SizedBox.shrink(),
            ),
            home: NotificationCenterScreen(
              now: () => DateTime(2026, 11, 30, 23, 10),
            ),
          ),
        ),
      );
      final canTakeScreenshot = await prepareScreenshot();
      await tester.pumpAndSettle();

      expect(find.textContaining('Nhắc nhở tiêm chủng'), findsOneWidget);
      final quietHours = find.text(
        'Thông báo sẽ được chuyển đến im lặng để tránh làm phiền bạn.',
      );
      await tester.scrollUntilVisible(
        quietHours,
        200,
        scrollable: find.byType(Scrollable).last,
      );
      final quietHoursPolicy = tester.widget<Text>(quietHours);
      expect(quietHoursPolicy.maxLines, isNull);
      expect(quietHoursPolicy.overflow, isNull);
      expect(tester.takeException(), isNull);
      if (canTakeScreenshot) {
        await binding.takeScreenshot('day15-notification-large-text-android');
      }
      semantics.dispose();
    },
  );
}

class _FakePreferencesNotifier extends NotificationPreferencesNotifier {
  _FakePreferencesNotifier(this._preferences);

  final NotificationPreferences? _preferences;

  @override
  Future<NotificationPreferences> build() async {
    final preferences = _preferences;
    if (preferences == null) throw StateError('no preferences');
    return preferences;
  }
}

NotificationPreferences _quietPrefs() => NotificationPreferences(
  userId: 'u1',
  version: 1,
  nearbyLostCases: true,
  chatMessages: true,
  adoptionUpdates: true,
  quietHoursEnabled: true,
  quietHoursStart: '21:30',
  quietHoursEnd: '06:00',
  updatedAt: DateTime.utc(2026, 11, 30),
);

class _FakeNotificationApi extends NotificationApi {
  _FakeNotificationApi() : super(Dio());

  @override
  Future<int> processDueReminders({required String accessToken}) async => 0;

  @override
  Future<NotificationListResult> listNotifications({
    required String accessToken,
    int limit = 20,
    String? cursor,
    bool unreadOnly = false,
  }) async => NotificationListResult(
    items: [
      PawMateNotification(
        id: 'large-text',
        type: 'reminder_due',
        title: 'Nhắc nhở tiêm chủng cho Mochi vào ngày mai',
        body:
            'Đừng quên lịch hẹn tiêm phòng định kỳ cho bé cưng. Hãy chuẩn bị sổ sức khỏe trước khi đến phòng khám.',
        createdAt: DateTime.utc(2026, 8, 4, 8),
      ),
    ],
    total: 1,
    unreadCount: 1,
    limit: limit,
  );
}
