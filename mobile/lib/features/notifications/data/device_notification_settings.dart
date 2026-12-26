import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Whether the phone itself lets PawMate show notifications.
abstract interface class DeviceNotificationSettings {
  Future<bool> isEnabled();

  /// Opens PawMate's notification page in the phone's settings.
  Future<void> open();
}

final deviceNotificationSettingsProvider = Provider<DeviceNotificationSettings>(
  (ref) => PluginDeviceNotificationSettings(FlutterLocalNotificationsPlugin()),
);

final deviceNotificationsEnabledProvider = FutureProvider<bool>(
  (ref) => ref.watch(deviceNotificationSettingsProvider).isEnabled(),
  retry: (_, _) => null,
);

class PluginDeviceNotificationSettings implements DeviceNotificationSettings {
  const PluginDeviceNotificationSettings(this._plugin);

  final FlutterLocalNotificationsPlugin _plugin;

  @override
  Future<bool> isEnabled() async {
    // Unknown counts as enabled: never ask for something already allowed.
    return switch (defaultTargetPlatform) {
      TargetPlatform.android =>
        await _plugin
                .resolvePlatformSpecificImplementation<
                  AndroidFlutterLocalNotificationsPlugin
                >()
                ?.areNotificationsEnabled() ??
            true,
      TargetPlatform.iOS =>
        (await _plugin
                    .resolvePlatformSpecificImplementation<
                      IOSFlutterLocalNotificationsPlugin
                    >()
                    ?.checkPermissions())
                ?.isEnabled ??
            true,
      _ => true,
    };
  }

  @override
  Future<void> open() => _plugin.openAppNotificationSettings();
}
