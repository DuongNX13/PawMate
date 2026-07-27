import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_comment_provider.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_api.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_comment_api.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_status_api.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_case_models.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_comment_models.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_comment_screen.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_status_screen.dart';

import '../features/rescue/rescue_comment_test_fixtures.dart';
import '../features/rescue/rescue_test_fixtures.dart';
import '../test_support/ui_test_helpers.dart';

const _goldenKey = Key('day46-rescue-golden-root');
const _viewport = Size(390, 844);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() async {
    GoogleFonts.config.allowRuntimeFetching = false;
    await loadPawMateTestFonts();
  });

  testWidgets('P2-07 Case Status Update golden at 390x844', (tester) async {
    await _pump(
      tester,
      wrap: (child) => ProviderScope(
        overrides: [
          rescueApiProvider.overrideWithValue(
            FakeRescueSource(
              detail: sampleCaseDetail(canUpdateStatus: true, version: 3),
            ),
          ),
          rescueStatusSourceProvider.overrideWithValue(_NoopStatusSource()),
          authAccessTokenProvider.overrideWith((ref) async => 'golden-owner'),
        ],
        child: child,
      ),
      child: const RescueStatusScreen(caseId: sampleCommentCaseId),
    );

    expect(find.text('Cập nhật trạng thái'), findsOneWidget);
    expect(find.text('Lưu trạng thái'), findsOneWidget);
    expectNoFlutterOverflow(tester);
    await expectLater(
      find.byKey(_goldenKey),
      matchesGoldenFile('goldens/day46/p2-07-case-status-390x844.png'),
    );
  });

  testWidgets('P2-08 Case Discussion golden at 390x844', (tester) async {
    final comments = [
      sampleComments().first,
      RescueComment(
        commentId: '44444444-4444-4444-8444-444444444444',
        caseId: sampleCommentCaseId,
        author: const RescueCommentAuthor(displayName: 'Hà My'),
        body: 'Mình sẽ theo dõi thêm ở khu vực công khai và cập nhật tại đây.',
        media: const [],
        createdAt: DateTime.utc(2026, 7, 27, 10, 20),
        updatedAt: DateTime.utc(2026, 7, 27, 10, 20),
        moderationState: RescueCommentModerationState.visible,
        replyToCommentId: '11111111-1111-4111-8111-111111111111',
      ),
    ];
    await _pump(
      tester,
      wrap: (child) => ProviderScope(
        overrides: [
          rescueCommentSourceProvider.overrideWithValue(
            FakeRescueCommentSource(comments: comments),
          ),
          rescueCommentClockProvider.overrideWithValue(
            () => DateTime.utc(2026, 7, 27, 10, 30),
          ),
          authAccessTokenProvider.overrideWith((ref) async => 'golden-viewer'),
          rescueApiProvider.overrideWithValue(
            FakeRescueSource(detail: sampleCaseDetail()),
          ),
        ],
        child: child,
      ),
      child: const RescueCommentScreen(
        caseId: sampleCommentCaseId,
        discussionMode: true,
      ),
    );

    expect(find.text('Trao đổi ca cứu hộ'), findsOneWidget);
    expect(find.text('Phản hồi Lâm Hoàng'), findsOneWidget);
    expectNoFlutterOverflow(tester);
    await expectLater(
      find.byKey(_goldenKey),
      matchesGoldenFile('goldens/day46/p2-08-case-discussion-390x844.png'),
    );
  });
}

Future<void> _pump(
  WidgetTester tester, {
  required Widget Function(Widget child) wrap,
  required Widget child,
}) async {
  await setTestViewport(tester, size: _viewport);
  await tester.pumpWidget(
    wrap(
      RepaintBoundary(
        key: _goldenKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: AppTheme.light(),
          home: child,
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

class _NoopStatusSource implements RescueStatusSource {
  @override
  Future<RescueCaseDetail> markFound({
    required String accessToken,
    required String caseId,
    required int expectedVersion,
    required String idempotencyKey,
  }) async => throw UnimplementedError();
}
