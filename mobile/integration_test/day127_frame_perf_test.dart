// Day 127 performance probe: real Vet list and Rescue home scrolled against
// the local backend, run with `flutter drive --profile` so FrameTiming values
// come from a profile build. Measurement only; there is no frozen jank limit.
import 'dart:ui' as ui;

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:integration_test/integration_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/core/network/app_dio.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/data/authenticated_dio.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_home_screen.dart';
import 'package:pawmate_mobile/features/vets/presentation/vet_list_screen.dart';

const _apiBaseUrl = String.fromEnvironment(
  'PAWMATE_API_BASE_URL',
  defaultValue: 'http://10.0.2.2:3000',
);
const _frameBudgetUs = 16667;
const _scrollPasses = 6;

void main() {
  final binding = IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  binding.framePolicy = LiveTestWidgetsFlutterBindingFramePolicy.fullyLive;

  testWidgets('Day127 frame timings on Vet list and Rescue home', (
    tester,
  ) async {
    final dio = Dio(BaseOptions(baseUrl: _apiBaseUrl));
    final session = await AuthApi(
      dio,
    ).login(email: 'mobile-e2e-owner@pawmate.test', password: 'Pawmate123');
    final router = GoRouter(
      initialLocation: '/vets/list',
      routes: [
        GoRoute(path: '/vets/list', builder: (_, _) => const VetListScreen()),
        GoRoute(
          path: '/rescue',
          builder: (_, _) =>
              const RescueHomeScreen(browseEnabled: true, createEnabled: true),
        ),
      ],
    );
    addTearDown(router.dispose);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          dioProvider.overrideWith((ref) => dio),
          authenticatedDioProvider.overrideWith((ref) => dio),
          authAccessTokenProvider.overrideWith(
            (ref) async => session.accessToken,
          ),
        ],
        child: MaterialApp.router(
          theme: AppTheme.light(),
          routerConfig: router,
        ),
      ),
    );
    await _settle(tester);

    final report = <String, Object>{};
    report['vet_list'] = await _measureScroll(tester);
    router.go('/rescue');
    await _settle(tester);
    report['rescue_home'] = await _measureScroll(tester);
    binding.reportData = {'day127_frames': report};
    // ignore: avoid_print
    print('DAY127 FRAMES $report');
  }, timeout: const Timeout(Duration(minutes: 5)));
}

Future<void> _settle(WidgetTester tester) async {
  for (var i = 0; i < 30; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

Future<Map<String, Object>> _measureScroll(WidgetTester tester) async {
  final timings = <ui.FrameTiming>[];
  void observe(List<ui.FrameTiming> values) => timings.addAll(values);
  SchedulerBinding.instance.addTimingsCallback(observe);
  try {
    final scrollable = find.byType(Scrollable).first;
    for (var i = 0; i < _scrollPasses; i++) {
      await tester.fling(scrollable, const Offset(0, -600), 2500);
      await _settle(tester);
      await tester.fling(scrollable, const Offset(0, 600), 2500);
      await _settle(tester);
    }
  } finally {
    SchedulerBinding.instance.removeTimingsCallback(observe);
  }
  return _summarize(timings);
}

Map<String, Object> _summarize(List<ui.FrameTiming> timings) {
  int pct(List<int> sorted, double p) => sorted.isEmpty
      ? 0
      : sorted[((sorted.length - 1) * p).round()];
  final build = timings.map((t) => t.buildDuration.inMicroseconds).toList()
    ..sort();
  final raster = timings.map((t) => t.rasterDuration.inMicroseconds).toList()
    ..sort();
  final slow = timings
      .where(
        (t) =>
            t.buildDuration.inMicroseconds > _frameBudgetUs ||
            t.rasterDuration.inMicroseconds > _frameBudgetUs,
      )
      .length;
  return {
    'frames': timings.length,
    'slow_frames': slow,
    'slow_pct': timings.isEmpty ? 0 : (slow * 1000 ~/ timings.length) / 10,
    'build_p50_us': pct(build, .5),
    'build_p90_us': pct(build, .9),
    'build_p99_us': pct(build, .99),
    'raster_p50_us': pct(raster, .5),
    'raster_p90_us': pct(raster, .9),
    'raster_p99_us': pct(raster, .99),
  };
}
