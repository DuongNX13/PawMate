import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/pets/application/home_highlights_provider.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/presentation/pet_list_screen.dart';
import 'package:pawmate_mobile/features/profile/presentation/profile_screen.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_providers.dart';

import '../../test_support/ui_test_helpers.dart';

void main() {
  for (final (size, scale) in const [
    (Size(390, 844), 1.0),
    (Size(320, 568), 2.0),
  ]) {
    for (final (card, screen) in const [
      ('home-adoption-card', 'Màn Nhận nuôi'),
      ('home-nearby-vet-card', 'Màn Phòng khám'),
    ]) {
      testWidgets('BUG-063 $card opens without a pet at text $scale', (
        tester,
      ) async {
        await _pump(tester, '/pets', size: size, scale: scale);

        expect(find.text('Thêm thú cưng'), findsOneWidget);
        await tester.ensureVisible(find.byKey(Key(card)));
        await tester.pumpAndSettle();
        expectNoFlutterOverflow(tester);
        await tester.tap(find.byKey(Key(card)));
        await tester.pumpAndSettle();

        expect(find.text(screen), findsOneWidget);
      });
    }
  }

  testWidgets('BUG-019 "Xem tất cả" on the profile opens the pet list', (
    tester,
  ) async {
    await _pump(tester, '/profile', size: const Size(390, 844), scale: 1);

    await tester.tap(find.byKey(const Key('profile-view-all-pets')));
    await tester.pumpAndSettle();

    expect(find.text('Màn Danh sách'), findsOneWidget);
  });
}

Future<void> _pump(
  WidgetTester tester,
  String location, {
  required Size size,
  required double scale,
}) async {
  await setTestViewport(tester, size: size);
  Widget page(String text) => Scaffold(body: Text(text));
  final router = GoRouter(
    initialLocation: location,
    routes: [
      GoRoute(path: '/pets', builder: (_, _) => const PetHomeScreen()),
      GoRoute(path: '/profile', builder: (_, _) => const ProfileScreen()),
      GoRoute(path: '/pets/list', builder: (_, _) => page('Màn Danh sách')),
      GoRoute(path: '/adoption', builder: (_, _) => page('Màn Nhận nuôi')),
      GoRoute(path: '/vets/map', builder: (_, _) => page('Màn Phòng khám')),
    ],
  );
  addTearDown(router.dispose);
  await tester.pumpWidget(
    ProviderScope(
      retry: (_, _) => null,
      overrides: [
        petBackendListProvider.overrideWith((ref) async => const []),
        authSessionSnapshotProvider.overrideWith((ref) async => null),
        upcomingRemindersProvider.overrideWith((ref) async => const []),
        homeFeaturedVetProvider.overrideWith((ref) async => null),
        homeRescueAlertProvider.overrideWith((ref) async => null),
      ],
      child: MaterialApp.router(
        theme: AppTheme.light(),
        builder: testTextScaleBuilder(scale),
        routerConfig: router,
      ),
    ),
  );
  await tester.pumpAndSettle();
}
