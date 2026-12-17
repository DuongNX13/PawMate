import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';
import 'package:pawmate_mobile/core/widgets/pawmate_ui.dart';

import '../../test_support/day10_foundation_harness.dart';
import '../../test_support/ui_test_helpers.dart';

void main() {
  setUpAll(loadPawMateTestFonts);

  testWidgets('button exposes primary, loading and disabled semantics', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    var taps = 0;
    await tester.pumpWidget(
      _app(
        Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            PawMateButton(
              key: const Key('primary-button'),
              label: 'Lưu hồ sơ',
              onPressed: () => taps++,
            ),
            PawMateButton(
              key: const Key('loading-button'),
              label: 'Đang lưu',
              onPressed: () => taps++,
              isLoading: true,
            ),
            const PawMateButton(
              key: Key('disabled-button'),
              label: 'Không khả dụng',
              onPressed: null,
            ),
          ],
        ),
      ),
    );

    expect(
      tester.getSize(find.byKey(const Key('primary-button'))).height,
      greaterThanOrEqualTo(AppControlSize.buttonHeight),
    );
    await tester.tap(find.text('Lưu hồ sơ'));
    await tester.tap(find.text('Đang lưu'));
    expect(taps, 1);
    expect(find.bySemanticsLabel('Lưu hồ sơ'), findsOneWidget);
    expect(find.bySemanticsLabel('Không khả dụng'), findsOneWidget);
    expectNoFlutterOverflow(tester);
  });

  testWidgets('text field keeps visible label, error and 48dp input', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(360, 800));
    final controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      _app(
        PawMateTextField(
          label: 'Tên thú cưng',
          hintText: 'Ví dụ: Bắp',
          isRequired: true,
          errorText: 'Vui lòng nhập tên',
          controller: controller,
        ),
      ),
    );

    expect(find.textContaining('Tên thú cưng'), findsOneWidget);
    expect(find.text('Vui lòng nhập tên'), findsOneWidget);
    await tester.enterText(find.byType(TextFormField), 'Mochi');
    expect(controller.text, 'Mochi');
    expect(
      tester.getSize(find.byType(TextFormField)).height,
      greaterThanOrEqualTo(AppControlSize.inputHeight),
    );
    expectNoFlutterOverflow(tester);
  });

  testWidgets('card, chip and status have non-color interaction cues', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    var cardTaps = 0;
    var chipTaps = 0;
    await tester.pumpWidget(
      _app(
        Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            PawMateCard(
              semanticLabel: 'Hồ sơ Mochi',
              onTap: () => cardTaps++,
              child: const Text('Mochi'),
            ),
            PawMateChip(
              label: 'Đang mở',
              selected: true,
              onPressed: () => chipTaps++,
            ),
            const PawMateStatus(
              label: 'Trạng thái tìm kiếm',
              value: PawMateStatusValue.unresolved,
            ),
          ],
        ),
      ),
    );

    await tester.tap(find.text('Mochi'));
    await tester.tap(find.text('Đang mở'));
    expect(cardTaps, 1);
    expect(chipTaps, 1);
    expect(find.text('Chưa thấy'), findsOneWidget);
    expect(
      find.bySemanticsLabel('Trạng thái tìm kiếm: Chưa thấy'),
      findsOneWidget,
    );
    expectNoFlutterOverflow(tester);
  });

  testWidgets('upload tile exposes retry and remove states', (tester) async {
    await setTestViewport(tester, size: const Size(390, 844));
    final semantics = tester.ensureSemantics();
    var retries = 0;
    var removes = 0;
    await tester.pumpWidget(
      _app(
        Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            PawMateUploadTile(
              label: 'Ảnh thú cưng',
              state: PawMateUploadState.error,
              onRetry: () => retries++,
            ),
            PawMateUploadTile(
              label: 'Video thú cưng',
              state: PawMateUploadState.uploaded,
              onRemove: () => removes++,
            ),
          ],
        ),
      ),
    );

    await tester.tap(find.text('Tải lên thất bại'));
    await tester.tap(find.byTooltip('Xóa tệp đã tải lên'));
    expect(retries, 1);
    expect(removes, 1);
    expect(find.bySemanticsLabel('Xóa tệp đã tải lên'), findsOneWidget);
    expectNoFlutterOverflow(tester);
    semantics.dispose();
  });

  testWidgets('top bar and fixed CTA keep 48dp targets at large text', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(360, 800));
    final semantics = tester.ensureSemantics();
    var backTaps = 0;
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        builder: testTextScaleBuilder(1.3),
        home: PawMatePageScaffold(
          topBar: PawMateTopBar(
            title: 'Biểu mẫu dài',
            showBackButton: true,
            onBack: () => backTaps++,
          ),
          fixedCtaBar: PawMateFixedCtaBar(
            primaryAction: PawMateAction(label: 'Tiếp tục', onPressed: () {}),
            secondaryAction: PawMateAction(
              label: 'Để sau',
              onPressed: () {},
              variant: PawMateButtonVariant.secondary,
            ),
          ),
          body: const SizedBox.expand(),
        ),
      ),
    );

    final backFinder = find.widgetWithIcon(IconButton, Icons.arrow_back);
    final backRect = tester.getRect(backFinder);
    final ctaRect = tester.getRect(find.text('Tiếp tục'));
    expect(
      backRect.bottom,
      lessThanOrEqualTo(ctaRect.top),
      reason: 'Back button $backRect must not overlap fixed CTA $ctaRect.',
    );
    expect(ctaRect.top, greaterThan(600));
    await tester.tap(backFinder);
    expect(backTaps, 1);
    expect(tester, meetsGuideline(androidTapTargetGuideline));
    expect(tester, meetsGuideline(labeledTapTargetGuideline));
    expectNoFlutterOverflow(tester);
    semantics.dispose();
  });

  testWidgets('state view announces recovery and toast uses live region', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    final semantics = tester.ensureSemantics();
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        home: Builder(
          builder: (context) => Scaffold(
            body: Column(
              children: [
                Expanded(
                  child: PawMateStateView(
                    type: PawMateStateType.offline,
                    title: 'Không tải được dữ liệu',
                    message: 'Kiểm tra Wifi hoặc 4G.',
                    primaryActionLabel: 'Thử lại',
                    onPrimaryAction: () {},
                  ),
                ),
                PawMateButton(
                  label: 'Hiện thông báo',
                  onPressed: () => PawMateToast.show(
                    context,
                    message: 'Cập nhật thành công',
                    type: PawMateToastType.success,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    final stateSemantics = tester.getSemantics(find.byType(PawMateStateView));
    expect(
      stateSemantics.label,
      contains('Không tải được dữ liệu. Kiểm tra Wifi hoặc 4G.'),
    );
    await tester.tap(find.text('Hiện thông báo'));
    await tester.pump();
    expect(find.text('Cập nhật thành công'), findsOneWidget);
    expectNoFlutterOverflow(tester);
    semantics.dispose();
  });

  for (final width in [390.0, 360.0, 412.0, 430.0]) {
    testWidgets('foundation harness fits ${width.toInt()}x844', (tester) async {
      await setTestViewport(tester, size: Size(width, 844));
      for (final surface in Day10FoundationSurface.values) {
        await tester.pumpWidget(buildDay10FoundationHarness(surface));
        await tester.pump();
        expectNoFlutterOverflow(tester);
      }
    });
  }
}

Widget _app(Widget child) {
  return MaterialApp(
    theme: AppTheme.light(),
    home: Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppSpacing.s16),
          child: child,
        ),
      ),
    ),
  );
}
