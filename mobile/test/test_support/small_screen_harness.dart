import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';

import 'text_layout_audit.dart';
import 'ui_test_helpers.dart';

/// A phone to lay a screen out on.
class SmallScreen {
  const SmallScreen(
    this.width,
    this.height, {
    this.textScale = 1,
    this.safeArea = true,
  });

  final double width;
  final double height;
  final double textScale;

  /// Status bar of 24 and home indicator of 34, as on the phones tested.
  final bool safeArea;

  String get label =>
      '${width.round()}x${height.round()} text ${(textScale * 100).round()}%'
      '${safeArea ? '' : ' without safe area'}';
}

/// Where BUG-057 and BUG-068 were reported: every text must be readable.
const smallScreens = [
  SmallScreen(320, 568),
  SmallScreen(320, 568, safeArea: false),
  SmallScreen(360, 800),
  SmallScreen(390, 844, textScale: 2),
];

/// Harder mixes that only have to lay out without overflowing.
const otherScreens = [
  SmallScreen(320, 568, textScale: 2),
  SmallScreen(360, 800, textScale: 1.3),
  SmallScreen(360, 800, textScale: 2),
  SmallScreen(390, 844, textScale: 1.3),
];

/// Names of one long word, which cannot wrap between words.
const oneWordPetName = 'Chubbyfluffykins';
const oneWordOwnerName = 'Christopherson';
const oneWordClinicName = 'Longkhanhveterinaryhospital';

/// An address wider than a clinic card at every size checked, made of parts
/// that each fit on a line.
const wideAddressClinicName = 'Phòng khám Longkhanhpets.thucungvietnam.com.vn';

/// Large text on narrow phones. Not among the reported sizes, but the fixes
/// hold there too, so the text is checked as well.
const largeTextNarrowScreens = [
  SmallScreen(320, 568, textScale: 2),
  SmallScreen(360, 800, textScale: 2),
];

/// The size the screens were designed on; it must look the same as before.
const designScreen = SmallScreen(390, 844);

// The data of the report, long enough to break a layout that only fits demos.
const longOwnerName = 'Nguyễn Thị Hồng Phượng';
const longEmail = 'nguyen.thi.hong.phuong.1990@pawmate.test';
const longPetName = 'Công Chúa Bông Xù Đáng Yêu Nhất Quả Đất Của Mẹ Hà';
const shortPetName = 'Bưởi';
const longClinicName = 'Bệnh viện thú cưng Longkhanhpets.com';
const longAddress = '125 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP Hồ Chí Minh';
const veryLongAddress =
    'Số 125/45/7 Đường Nguyễn Thị Minh Khai, Khu phố 4, Phường Bến Nghé, '
    'Quận 1, Thành phố Hồ Chí Minh, Việt Nam';
const clinicTotal = 80;

const screenshotKey = Key('small-screen-root');

Future<void> pumpSmallScreen(
  WidgetTester tester,
  SmallScreen screen,
  Widget home, {
  List<Override> overrides = const [],
  ProviderContainer? container,
  List<ImageProvider> images = const [],
}) async {
  // Reading the font files is real IO, which the test's fake time never runs.
  await tester.runAsync(loadPawMateTestFonts);
  await setTestViewport(tester, size: Size(screen.width, screen.height));
  if (screen.safeArea) {
    tester.view.viewPadding = const FakeViewPadding(top: 24, bottom: 34);
    tester.view.padding = const FakeViewPadding(top: 24, bottom: 34);
    addTearDown(tester.view.resetViewPadding);
    addTearDown(tester.view.resetPadding);
  }
  // Decode before the screen asks for its images: a decode started by the
  // screen in the test's fake time zone would never finish.
  await _decodeImages(tester, images);
  final app = RepaintBoundary(
    key: screenshotKey,
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      builder: testTextScaleBuilder(screen.textScale),
      home: home,
    ),
  );
  await tester.pumpWidget(
    container != null
        ? UncontrolledProviderScope(container: container, child: app)
        : ProviderScope(overrides: overrides, child: app),
  );
  await _settle(tester);
}

/// Loading spinners never settle, so give up on waiting for them.
Future<void> settleSmallScreen(WidgetTester tester) => _settle(tester);

Future<void> _settle(WidgetTester tester) async {
  for (var i = 0; i < 12; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

Future<void> _decodeImages(
  WidgetTester tester,
  List<ImageProvider> images,
) async {
  await tester.pumpWidget(const MaterialApp(home: SizedBox.shrink()));
  final context = tester.element(find.byType(SizedBox));
  await tester.runAsync(() async {
    for (final root in ['assets/images', 'assets/icons']) {
      for (final file in Directory(
        root,
      ).listSync(recursive: true).whereType<File>()) {
        final asset = file.path.replaceAll(r'\', '/');
        if (!RegExp(r'\.(png|jpg|jpeg|webp)$').hasMatch(asset)) continue;
        await precacheImage(AssetImage(asset), context);
      }
    }
    for (final image in images) {
      await precacheImage(image, context);
    }
  });
}

/// The longest vertical scroller on screen, the one that moves the page.
ScrollPosition? mainScrollPosition(WidgetTester tester) {
  ScrollPosition? best;
  for (final state in tester.stateList<ScrollableState>(
    find.byType(Scrollable),
  )) {
    if (state.context.findAncestorWidgetOfExactType<EditableText>() != null) {
      continue;
    }
    if (axisDirectionToAxis(state.axisDirection) != Axis.vertical) continue;
    final position = state.position;
    if (best == null || position.maxScrollExtent > best.maxScrollExtent) {
      best = position;
    }
  }
  return best;
}

/// Lazy lists learn their length while scrolling, so ask more than once.
Future<void> scrollToEnd(WidgetTester tester) async {
  final position = mainScrollPosition(tester);
  if (position == null) return;
  for (var i = 0; i < 3; i++) {
    position.jumpTo(position.maxScrollExtent);
    await _settle(tester);
  }
}

/// Raises the on-screen keyboard.
Future<void> showKeyboard(WidgetTester tester, {double height = 260}) async {
  tester.view.viewInsets = FakeViewPadding(bottom: height);
  addTearDown(tester.view.resetViewInsets);
  await _settle(tester);
}

/// For the harder sizes: the screen may still shorten a text there, but it
/// must not break its layout anywhere down the page.
Future<void> expectNoOverflowAnywhere(WidgetTester tester) async {
  expectNoFlutterOverflow(tester);
  await auditText(tester);
  expectNoFlutterOverflow(tester);
}

/// Every control a finger has to hit stays at least 48 by 48.
void expectTouchTarget(WidgetTester tester, Finder finder) {
  final size = tester.getSize(finder);
  expect(size.width, greaterThanOrEqualTo(48), reason: 'width of $finder');
  expect(size.height, greaterThanOrEqualTo(48), reason: 'height of $finder');
}

/// Fails with the list of texts that cannot be read in full. Texts in [known]
/// are left out: they are recorded as open in the handover.
///
/// [shows] are the texts that make the state under test what it is. A state
/// that is gone by the time of the scan would pass without being tested, so
/// each of them has to have been read. See [auditText] for [fromHere].
Future<void> expectAllTextReadable(
  WidgetTester tester, {
  Finder? ignore,
  Set<String> known = const {},
  List<String> shows = const [],
  bool fromHere = false,
}) async {
  expectNoFlutterOverflow(tester);
  final read = <String>{};
  final issues = await auditText(
    tester,
    ignore: ignore,
    fromHere: fromHere,
    read: read,
  );
  expectNoFlutterOverflow(tester);
  expect(
    read,
    containsAll(shows),
    reason: 'the state under test must be on screen when it is read',
  );
  expect(
    [
      for (final issue in issues)
        if (!known.contains(issue.text.replaceAll('\u200B', '')))
          issue.toString(),
    ],
    isEmpty,
    reason: 'every text must be readable in full',
  );
}

/// For a case where [word] has to break, as it is wider than the line the
/// screen gives it. The screen may have exactly [issues], so whatever else goes
/// wrong there is still caught, and that line is [room] wide.
Future<void> expectOnlyIssues(
  WidgetTester tester,
  List<String> issues, {
  required String word,
  required double room,
}) async {
  expectNoFlutterOverflow(tester);
  final found = await auditText(tester);
  expectNoFlutterOverflow(tester);
  expect(found.map((issue) => '$issue'), unorderedEquals(issues));

  // A lazy list may not have built the text again after the scan.
  final text = find.textContaining(word);
  final position = mainScrollPosition(tester)!;
  for (
    var y = 0.0;
    text.evaluate().isEmpty && y <= position.maxScrollExtent;
    y += 80
  ) {
    position.jumpTo(y);
    await tester.pump();
  }
  final paragraph = tester.renderObject<RenderParagraph>(
    find.descendant(of: text.first, matching: find.byType(RichText)).first,
  );
  final painter = TextPainter(
    text: TextSpan(text: word, style: paragraph.text.style),
    textDirection: TextDirection.ltr,
    textScaler: paragraph.textScaler,
  )..layout();
  expect(paragraph.constraints.maxWidth, moreOrLessEquals(room, epsilon: 0.5));
  expect(painter.width, greaterThan(paragraph.constraints.maxWidth));
  painter.dispose();
}
