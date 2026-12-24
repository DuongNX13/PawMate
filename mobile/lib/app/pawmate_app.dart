import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../features/reminders/application/reminder_alarm_sync.dart';
import 'connection_banner.dart';
import 'router/app_back_navigation.dart';
import 'router/app_router.dart';
import 'theme/app_theme.dart';
import 'theme/pawmate_scroll_behavior.dart';

class PawMateApp extends ConsumerWidget {
  const PawMateApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    // Keeps the reminders on this phone up to date while the app is open.
    ref.listen(reminderAlarmSyncProvider, (_, _) {});

    return MaterialApp.router(
      title: 'PawMate',
      debugShowCheckedModeBanner: false,
      restorationScopeId: 'pawmate-app',
      theme: AppTheme.light(),
      themeMode: ThemeMode.light,
      scrollBehavior: const PawMateScrollBehavior(),
      locale: const Locale('vi', 'VN'),
      supportedLocales: const [Locale('vi', 'VN')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      builder: (context, child) => AnnotatedRegion(
        value: AppTheme.systemUiOverlayStyle,
        child: ConnectionBanner(child: child ?? const SizedBox.shrink()),
      ),
      routeInformationProvider: router.routeInformationProvider,
      routeInformationParser: router.routeInformationParser,
      routerDelegate: router.routerDelegate,
      backButtonDispatcher: ref.watch(appBackButtonDispatcherProvider),
      onNavigationNotification: AppBackButtonDispatcher.receiveEveryBack,
    );
  }
}
