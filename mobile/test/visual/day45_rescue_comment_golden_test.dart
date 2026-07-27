import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_comment_provider.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_api.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_comment_api.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_comment_models.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_comment_screen.dart';

import '../features/rescue/rescue_comment_test_fixtures.dart';
import '../features/rescue/rescue_test_fixtures.dart';
import '../test_support/ui_test_helpers.dart';

const _goldenKey = Key('day45-rescue-comment-golden-root');
const _viewport = Size(390, 844);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() async {
    GoogleFonts.config.allowRuntimeFetching = false;
    await loadPawMateTestFonts();
  });

  testWidgets('P2-06 Case Comment golden at 390x844', (tester) async {
    await _pumpComment(tester);

    expect(find.text('Bình luận'), findsOneWidget);
    expect(find.text('Lâm Hoàng'), findsOneWidget);
    expect(
      find.byKey(const Key('rescue-comment-privacy-warning')),
      findsOneWidget,
    );
    expect(find.byTooltip('Vị trí'), findsNothing);
    expectNoFlutterOverflow(tester);
    await expectLater(
      find.byKey(_goldenKey),
      matchesGoldenFile('goldens/day45/p2-06-case-comment-390x844.png'),
    );
  });

  testWidgets('P2-06 failed send keeps draft golden at 390x844', (
    tester,
  ) async {
    final source = FakeRescueCommentSource()..failSends = 1;
    await _pumpComment(tester, commentSource: source);
    await tester.enterText(
      find.byKey(const Key('rescue-comment-field')),
      'Mình vừa thấy bé gần công viên.',
    );
    await tester.pump();
    await tester.tap(find.byKey(const Key('rescue-comment-send')));
    await tester.pumpAndSettle();
    tester.testTextInput.hide();
    FocusManager.instance.primaryFocus?.unfocus();
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('rescue-comment-error')), findsOneWidget);
    expect(find.text('Gửi lại'), findsOneWidget);
    expect(find.text('Mình vừa thấy bé gần công viên.'), findsOneWidget);
    expectNoFlutterOverflow(tester);
    await expectLater(
      find.byKey(_goldenKey),
      matchesGoldenFile(
        'goldens/day45/p2-06-case-comment-send-failure-390x844.png',
      ),
    );
  });
}

Future<void> _pumpComment(
  WidgetTester tester, {
  FakeRescueCommentSource? commentSource,
}) async {
  await setTestViewport(tester, size: _viewport);
  final source = commentSource ?? FakeRescueCommentSource();
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        rescueCommentSourceProvider.overrideWithValue(source),
        authAccessTokenProvider.overrideWith((ref) async => 'golden-token'),
        rescueCommentClockProvider.overrideWithValue(
          () => DateTime.utc(2026, 7, 27, 10, 30),
        ),
        rescueApiProvider.overrideWithValue(
          FakeRescueSource(detail: sampleCaseDetail()),
        ),
        rescueCommentMediaBuilderProvider.overrideWithValue(
          _goldenMediaBuilder,
        ),
      ],
      child: RepaintBoundary(
        key: _goldenKey,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: AppTheme.light(),
          home: const RescueCommentScreen(caseId: sampleCommentCaseId),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

Widget _goldenMediaBuilder(BuildContext context, RescueCommentMedia media) {
  return Container(
    key: ValueKey('golden-comment-media-${media.mediaId}'),
    height: 150,
    decoration: BoxDecoration(
      gradient: const LinearGradient(
        colors: [AppColors.mint, AppColors.surfaceContainer],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ),
      borderRadius: BorderRadius.circular(AppRadius.md),
    ),
    alignment: Alignment.center,
    child: const Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(Icons.pets_rounded, size: 46, color: AppColors.deepGreen),
        SizedBox(height: AppSpacing.s8),
        Text('Ảnh manh mối đã làm sạch metadata'),
      ],
    ),
  );
}
