import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/features/safety/data/safety_api.dart';
import 'package:pawmate_mobile/features/safety/domain/safety_models.dart';
import 'package:pawmate_mobile/features/safety/presentation/blocked_people_screen.dart';
import 'package:pawmate_mobile/features/safety/presentation/safety_actions.dart';

import '../../test_support/ui_test_helpers.dart';
import 'fake_safety_source.dart';

const _target = SafetyTarget(SafetyTargetType.adoptionChat, 'thread-1');

Future<void> _pump(
  WidgetTester tester,
  FakeSafetySource source,
  Widget home, {
  Size size = const Size(390, 844),
  double textScale = 1,
}) async {
  await setTestViewport(tester, size: size);
  tester.platformDispatcher.textScaleFactorTestValue = textScale;
  addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [safetySourceProvider.overrideWithValue(source)],
      child: MaterialApp(theme: AppTheme.light(), home: home),
    ),
  );
  await tester.pumpAndSettle();
}

Widget _opener({VoidCallback? onBlocked}) => Scaffold(
  body: Consumer(
    builder: (context, ref, _) => TextButton(
      onPressed: () => showSafetyOptions(
        context,
        ref,
        title: 'Tùy chọn',
        target: _target,
        onBlocked: onBlocked ?? () {},
      ),
      child: const Text('Mở'),
    ),
  ),
);

Future<void> _openReport(WidgetTester tester) async {
  await tester.tap(find.text('Mở'));
  await tester.pumpAndSettle();
  await tester.tap(find.byKey(const Key('safety-option-report')));
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(loadPawMateTestFonts);

  testWidgets('a report needs a reason, then is sent once', (tester) async {
    final source = FakeSafetySource();
    await _pump(tester, source, _opener());
    await _openReport(tester);

    await tester.tap(find.byKey(const Key('report-submit')));
    await tester.pumpAndSettle();
    expect(source.reports, isEmpty);
    expect(find.text('Hãy chọn một lý do.'), findsOneWidget);

    await tester.tap(find.byKey(const Key('report-reason-scam')));
    await tester.enterText(find.byKey(const Key('report-note')), 'Đòi cọc');
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('report-submit')));
    await tester.tap(find.byKey(const Key('report-submit')));
    await tester.pumpAndSettle();

    expect(source.reports, [(_target, ReportReason.scam, 'Đòi cọc')]);
    expect(find.byKey(const Key('report-sheet')), findsNothing);
    expect(find.textContaining('Đã gửi báo cáo'), findsOneWidget);
  });

  testWidgets('a failed report stays open with the reason', (tester) async {
    final source = FakeSafetySource()
      ..error = const SafetyException('Đây là nội dung của bạn.');
    await _pump(tester, source, _opener());
    await _openReport(tester);

    await tester.tap(find.byKey(const Key('report-reason-spam')));
    await tester.ensureVisible(find.byKey(const Key('report-submit')));
    await tester.tap(find.byKey(const Key('report-submit')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('report-sheet')), findsOneWidget);
    expect(find.text('Đây là nội dung của bạn.'), findsOneWidget);
  });

  testWidgets('the report sheet fits a small screen with large text', (
    tester,
  ) async {
    await _pump(
      tester,
      FakeSafetySource(),
      _opener(),
      size: const Size(320, 568),
      textScale: 2,
    );
    await _openReport(tester);

    await tester.ensureVisible(find.byKey(const Key('report-submit')));
    await tester.pumpAndSettle();
    expectNoFlutterOverflow(tester);
  });

  testWidgets('blocking asks first', (tester) async {
    final source = FakeSafetySource();
    var blocked = 0;
    await _pump(tester, source, _opener(onBlocked: () => blocked += 1));

    for (final choice in ['Để sau', 'Chặn']) {
      await tester.tap(find.text('Mở'));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('safety-option-block')));
      await tester.pumpAndSettle();
      await tester.tap(find.text(choice));
      await tester.pumpAndSettle();
      expect(source.blocks, hasLength(choice == 'Chặn' ? 1 : 0));
    }

    expect(blocked, 1);
    expect(find.textContaining('Đã chặn'), findsOneWidget);
  });

  testWidgets('settings list blocked people and unblock them', (tester) async {
    final source = FakeSafetySource()
      ..people = [
        BlockedPerson(
          userId: 'user-1',
          displayName: 'Minh',
          blockedAt: DateTime.utc(2026, 12, 23),
        ),
      ];
    await _pump(tester, source, const BlockedPeopleScreen());

    expect(find.text('Minh'), findsOneWidget);
    await tester.tap(find.byKey(const Key('unblock-user-1')));
    await tester.pumpAndSettle();

    expect(source.unblocked, ['user-1']);
    expect(find.text('Minh'), findsNothing);
    expect(find.text('Bạn chưa chặn ai'), findsOneWidget);
  });

  testWidgets('the blocked list can be loaded again after an error', (
    tester,
  ) async {
    final source = FakeSafetySource()..error = const SafetyException('Lỗi thử');
    await _pump(tester, source, const BlockedPeopleScreen());
    expect(find.text('Lỗi thử'), findsOneWidget);

    source.error = null;
    await tester.tap(find.text('Thử lại'));
    await tester.pumpAndSettle();
    expect(find.text('Bạn chưa chặn ai'), findsOneWidget);
  });
}
