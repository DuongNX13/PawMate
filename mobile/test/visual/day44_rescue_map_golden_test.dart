import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_home_provider.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_api.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_location_service.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_case_models.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_map_models.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_map_canvas.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_map_screen.dart';

import '../features/rescue/rescue_test_fixtures.dart';
import '../test_support/ui_test_helpers.dart';

const _goldenKey = Key('day44-rescue-map-golden-root');
const _viewport = Size(390, 844);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() async {
    GoogleFonts.config.allowRuntimeFetching = false;
    await loadPawMateTestFonts();
  });

  testWidgets('P2-05 Rescue Map golden at 390x844', (tester) async {
    await _pumpMap(tester);

    expect(find.text('Bản đồ cứu hộ'), findsOneWidget);
    expect(find.text('Gần bạn nhất (3)'), findsOneWidget);
    expect(find.textContaining('10.7769'), findsNothing);
    expectNoFlutterOverflow(tester);
    await expectLater(
      find.byKey(_goldenKey),
      matchesGoldenFile('goldens/day44/p2-05-rescue-map-390x844.png'),
    );
  });

  testWidgets('P2-05 marker-card sheet golden at 390x844', (tester) async {
    await _pumpMap(tester);
    await tester.tap(
      find.byKey(
        const Key('golden-marker-22222222-2222-4222-8222-222222222222'),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Đang chọn Mực'), findsOneWidget);
    expectNoFlutterOverflow(tester);
    await expectLater(
      find.byKey(_goldenKey),
      matchesGoldenFile(
        'goldens/day44/p2-05-rescue-map-marker-sheet-390x844.png',
      ),
    );
  });
}

Future<void> _pumpMap(WidgetTester tester) async {
  await setTestViewport(tester, size: _viewport);
  final source = FakeRescueSource(
    pages: [samplePage(items: sampleCasesWithoutImages())],
  );
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        rescueApiProvider.overrideWithValue(source),
        rescueClockProvider.overrideWithValue(fixedRescueClock()),
        rescueLocationServiceProvider.overrideWithValue(
          const _GoldenLocationService(),
        ),
        rescueMapCanvasBuilderProvider.overrideWithValue(_goldenMapBuilder),
      ],
      child: RepaintBoundary(
        key: _goldenKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: AppTheme.light(),
          home: const RescueMapScreen(),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

Widget _goldenMapBuilder(
  RescueMapLocation center,
  List<RescueCaseSummary> items,
  ValueChanged<String> onMarkerTap,
  ValueChanged<Object> onMapUnavailable,
) {
  return ColoredBox(
    color: AppColors.lightBeige,
    child: CustomPaint(
      painter: const _GoldenMapPainter(),
      child: Stack(
        children: [
          for (var index = 0; index < items.length; index++)
            Positioned(
              left: 54.0 + index * 84,
              top: 250.0 + (index.isOdd ? 46 : 0),
              child: Semantics(
                button: true,
                label:
                    'Khu vực ước tính của ${items[index].petName}, ${items[index].publicLocation.areaLabel}',
                child: IconButton.filled(
                  key: ValueKey('golden-marker-${items[index].caseId}'),
                  tooltip: 'Khu vực ${items[index].petName}',
                  onPressed: () => onMarkerTap(items[index].caseId),
                  style: IconButton.styleFrom(
                    backgroundColor: AppColors.deepGreen,
                    foregroundColor: AppColors.white,
                    side: const BorderSide(color: AppColors.white, width: 3),
                  ),
                  icon: const Icon(Icons.pets_rounded),
                ),
              ),
            ),
        ],
      ),
    ),
  );
}

class _GoldenLocationService implements RescueLocationService {
  const _GoldenLocationService();

  @override
  Future<RescueMapLocation> resolveCurrentLocation() async =>
      const RescueMapLocation(latitude: 10.7769, longitude: 106.7009);
}

class _GoldenMapPainter extends CustomPainter {
  const _GoldenMapPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final road = Paint()
      ..color = AppColors.white.withValues(alpha: 0.88)
      ..strokeWidth = 12
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round;
    final minorRoad = Paint()
      ..color = AppColors.mint.withValues(alpha: 0.38)
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    final uncertainty = Paint()
      ..color = AppColors.mint.withValues(alpha: 0.18)
      ..style = PaintingStyle.fill;

    canvas.drawCircle(Offset(size.width * 0.48, 320), 142, uncertainty);
    for (var x = -40.0; x < size.width + 80; x += 72) {
      canvas.drawLine(Offset(x, 0), Offset(x + 120, size.height), minorRoad);
    }
    for (var y = 40.0; y < size.height; y += 86) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y + 30), minorRoad);
    }
    canvas.drawPath(
      Path()
        ..moveTo(-20, 190)
        ..cubicTo(80, 150, 150, 260, 230, 220)
        ..cubicTo(300, 185, 340, 250, size.width + 20, 210),
      road,
    );
  }

  @override
  bool shouldRepaint(covariant _GoldenMapPainter oldDelegate) => false;
}
