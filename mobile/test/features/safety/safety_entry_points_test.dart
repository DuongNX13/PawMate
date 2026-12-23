import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/adoption/data/adoption_api.dart';
import 'package:pawmate_mobile/features/adoption/presentation/adoption_profile_screen.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_api.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_comment_api.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_case_detail_screen.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_comment_screen.dart';
import 'package:pawmate_mobile/features/safety/data/safety_api.dart';
import 'package:pawmate_mobile/features/safety/domain/safety_models.dart';

import '../../test_support/ui_test_helpers.dart';
import '../../visual/day55_adoption_request_chat_golden_test.dart' as chat;
import '../adoption/adoption_ui_test_support.dart';
import '../rescue/rescue_comment_test_fixtures.dart';
import '../rescue/rescue_test_fixtures.dart';
import 'fake_safety_source.dart';

const _commentId = '22222222-2222-4222-8222-222222222222';

Future<FakeSafetySource> _pump(
  WidgetTester tester,
  Widget screen,
  List<Override> overrides,
) async {
  final safety = FakeSafetySource();
  await setTestViewport(tester, size: const Size(390, 844));
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        safetySourceProvider.overrideWithValue(safety),
        authAccessTokenProvider.overrideWith((ref) async => 'token'),
        ...overrides,
      ],
      child: MaterialApp(theme: AppTheme.light(), home: screen),
    ),
  );
  await tester.pumpAndSettle();
  return safety;
}

Future<void> _sendReport(WidgetTester tester) async {
  await tester.tap(find.byKey(const Key('report-reason-spam')));
  await tester.ensureVisible(find.byKey(const Key('report-submit')));
  await tester.tap(find.byKey(const Key('report-submit')));
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(loadPawMateTestFonts);

  testWidgets('the chat offers to report or block', (tester) async {
    await chat.pumpDay118Chat(tester, const Size(390, 844));

    await tester.tap(find.byKey(const Key('adoption-chat-options')));
    await tester.pumpAndSettle();

    expect(find.text('Báo cáo'), findsOneWidget);
    expect(find.text('Chặn người này'), findsOneWidget);
  });

  testWidgets('a rescue case is reported by its id', (tester) async {
    final safety = await _pump(
      tester,
      const RescueCaseDetailScreen(caseId: sampleCommentCaseId),
      [
        rescueApiProvider.overrideWithValue(
          FakeRescueSource(detail: sampleCaseDetail()),
        ),
      ],
    );
    final report = find.byKey(const Key('rescue-detail-report'));
    await tester.scrollUntilVisible(
      report,
      260,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(report);
    await tester.pumpAndSettle();
    await tester.tap(report);
    await tester.pumpAndSettle();
    await _sendReport(tester);

    expect(
      safety.reports.single.$1,
      const SafetyTarget(SafetyTargetType.rescueCase, sampleCommentCaseId),
    );
  });

  testWidgets('an adoption listing is reported by its id', (tester) async {
    final safety = await _pump(
      tester,
      const AdoptionProfileScreen(listingId: 'listing-1'),
      [adoptionSourceProvider.overrideWithValue(FakeAdoptionUiSource())],
    );
    await tester.tap(find.byKey(const Key('adoption-profile-report')));
    await tester.pumpAndSettle();
    await _sendReport(tester);

    expect(
      safety.reports.single.$1,
      const SafetyTarget(SafetyTargetType.adoptionListing, 'listing-1'),
    );
  });

  testWidgets('a comment is reported, and its author blocked', (tester) async {
    const target = SafetyTarget(SafetyTargetType.rescueComment, _commentId);
    final safety = await _pump(
      tester,
      const RescueCommentScreen(caseId: sampleCommentCaseId),
      [
        rescueCommentSourceProvider.overrideWithValue(
          FakeRescueCommentSource(),
        ),
        rescueApiProvider.overrideWithValue(
          FakeRescueSource(detail: sampleCaseDetail()),
        ),
      ],
    );
    final options = find.byKey(
      const ValueKey('rescue-comment-options-$_commentId'),
    );

    Future<void> choose(String option) async {
      await tester.ensureVisible(options);
      await tester.pumpAndSettle();
      await tester.tap(options);
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(Key(option)));
      await tester.pumpAndSettle();
    }

    await choose('safety-option-report');
    await _sendReport(tester);
    expect(safety.reports.single.$1, target);

    await choose('safety-option-block');
    await tester.tap(find.byKey(const Key('safety-block-confirm')));
    await tester.pumpAndSettle();
    expect(safety.blocks, [target]);
  });
}
