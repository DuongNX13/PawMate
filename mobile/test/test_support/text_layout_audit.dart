/// Two faults are not caught: text in one vertical viewport drawn over text in
/// another, and text cut off by a `ClipRect` with a clipper of its own, which
/// is read as the whole box of the clip. No screen checked here has either.
library;

import 'dart:math' as math;
import 'dart:ui' show BoxHeightStyle, BoxWidthStyle;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';

/// What can be wrong with a piece of text on a phone screen.
enum TextFault {
  /// Shortened with an ellipsis, stopped at its line limit, or scrolled out of
  /// sight inside its input field.
  truncated,

  /// Part of a line falls outside the box the text was given.
  clipped,

  /// A word is split across two lines.
  brokenWord,

  /// Two pieces of text are drawn on top of each other.
  overlap,

  /// No scroll position shows the line whole: something is painted over it, or
  /// it stays outside the screen or its container.
  covered,

  /// Text runs into the side edge of the button, pill or card that holds it.
  crowded,
}

class TextIssue {
  const TextIssue(this.fault, this.text, [this.detail = '']);

  final TextFault fault;
  final String text;
  final String detail;

  @override
  String toString() =>
      '${fault.name}: "$text"${detail.isEmpty ? '' : ' ($detail)'}';
}

/// Reads every piece of text the screen paints, including what is typed into
/// its fields, and reports the ones a person could not read in full.
///
/// The page is read at every vertical scroll position, and every row that
/// scrolls sideways at every position of its own, so an item cut off at the edge
/// of a row is fine as long as scrolling shows it whole. Subtrees matched by
/// [ignore] (for example labels drawn on a map) are not looked at.
///
/// A lazy list drops what is far from the screen, along with whatever only that
/// part remembers, such as open suggestions. [fromHere] reads the page from
/// where it stands down to its end and leaves alone what is above, so nothing
/// on show is dropped. Every text that was on screen at some point is added to
/// [read], without its break points: it is how a test knows that the state it
/// set up was still there.
Future<List<TextIssue>> auditText(
  WidgetTester tester, {
  Finder? ignore,
  double scrollStep = 40,
  bool fromHere = false,
  Set<String>? read,
}) async {
  final audit = _Audit(tester, {
    if (ignore != null)
      for (final element in ignore.evaluate()) element.renderObject!,
  });
  final rows = <ScrollableState>{};
  if (fromHere) {
    audit.from = _scrollables(tester, Axis.vertical).first.position.pixels;
  }

  void observe() {
    audit.observe();
    audit.observeFields();
  }

  Future<void> scroll(
    ScrollableState scrollable,
    Future<void> Function() look, {
    bool fromHere = false,
  }) async {
    final position = scrollable.position;
    final start = position.pixels;
    var offset = fromHere ? start : position.minScrollExtent;
    while (true) {
      position.jumpTo(offset);
      await tester.pump();
      await look();
      if (offset >= position.maxScrollExtent) break;
      offset = math.min(offset + scrollStep, position.maxScrollExtent);
    }
    position.jumpTo(start);
    await tester.pump();
  }

  /// Reads what is on screen, then each sideways row seen for the first time.
  Future<void> look() async {
    observe();
    for (final row in _scrollables(tester, Axis.horizontal)) {
      if (!row.mounted || !rows.add(row)) continue;
      if (row.position.maxScrollExtent <= row.position.minScrollExtent) {
        continue;
      }
      final before = [
        for (final axis in Axis.values)
          for (final other in _scrollables(tester, axis))
            (other, other.position.pixels),
      ];
      // A row built ahead of time is brought on screen before it is read.
      await Scrollable.ensureVisible(row.context, alignment: 0.5);
      await tester.pump();
      await scroll(row, () async => observe());
      for (final (other, pixels) in before) {
        if (other.mounted) other.position.jumpTo(pixels);
      }
      await tester.pump();
    }
  }

  await look();
  for (final page in _scrollables(tester, Axis.vertical)) {
    if (page.mounted) await scroll(page, look, fromHere: fromHere);
  }
  read?.addAll(audit.seen);
  return audit.issues();
}

/// Text fields own a scroller of their own; moving it says nothing about the
/// page.
List<ScrollableState> _scrollables(WidgetTester tester, Axis axis) => tester
    .stateList<ScrollableState>(find.byType(Scrollable))
    .where(
      (state) =>
          axisDirectionToAxis(state.axisDirection) == axis &&
          state.context.findAncestorWidgetOfExactType<EditableText>() == null,
    )
    .toList();

class _Clip {
  const _Clip(this.rect);
  final Rect rect;
}

class _Context {
  const _Context({
    this.clips = const [],
    this.swept = 0,
    this.scrolled = 0,
    this.layer,
    this.viewport,
    this.surface,
  });

  final List<_Clip> clips;

  /// How far the content has moved sideways and down, to know a line again
  /// after a scroll.
  final double swept;
  final double scrolled;

  /// The closest vertical viewport, or null for fixed content.
  final RenderObject? layer;

  /// The box of that viewport on screen.
  final Rect? viewport;

  /// The closest painted box behind this subtree.
  final Rect? surface;

  _Context copy({
    List<_Clip>? clips,
    double? swept,
    double? scrolled,
    RenderObject? layer,
    Rect? viewport,
    Rect? surface,
  }) => _Context(
    clips: clips ?? this.clips,
    swept: swept ?? this.swept,
    scrolled: scrolled ?? this.scrolled,
    layer: layer ?? this.layer,
    viewport: viewport ?? this.viewport,
    surface: surface ?? this.surface,
  );
}

class _Surface {
  const _Surface(this.order, this.rect, this.render);
  final int order;
  final Rect rect;
  final RenderObject render;
}

class _Text {
  const _Text({
    required this.order,
    required this.render,
    required this.plain,
    required this.value,
    required this.isIcon,
    required this.lines,
    required this.context,
    required this.boxesOf,
    required this.fontSize,
    this.exceededMaxLines = false,
    this.isTyped = false,
    this.scrollsSideways = false,
    this.scrollsDown = false,
  });

  /// Rows that a scroll view built ahead of time are laid out but not painted,
  /// so parts such as a floating label still sit where they were not drawn.
  bool isPainted(Rect line) {
    final viewport = context.viewport;
    return viewport == null ||
        (line.bottom > viewport.top && line.top < viewport.bottom);
  }

  final int order;
  final RenderBox render;
  final String plain;
  final String value;
  final bool isIcon;
  final List<Rect> lines;
  final _Context context;
  final List<TextBox> Function(TextSelection) boxesOf;
  final double fontSize;
  final bool exceededMaxLines;

  /// Typed into a field, which may scroll along one of its axes.
  final bool isTyped;
  final bool scrollsSideways;
  final bool scrollsDown;
}

class _Line {
  _Line(this.value, this.index, this.place);
  final String value;
  final int index;

  /// Position in the scrolled content, stable while the page moves.
  final Offset place;
  bool readable = false;
  String blocker = '';
}

class _Audit {
  _Audit(this.tester, this.ignored);

  static const _offScreen = 'off screen';

  final WidgetTester tester;
  final Set<RenderObject> ignored;

  final Map<String, TextIssue> _found = {};
  final List<_Line> _lines = [];
  final Set<String> seen = {};

  /// Where the reading of the page starts, when that is not at its top.
  double? from;

  late List<_Text> _texts;
  late List<_Surface> _surfaces;
  int _order = 0;

  /// What the user typed counts as text too. A field that scrolls inside
  /// itself shows only part of it.
  void observeFields() {
    for (final element in find.byType(EditableText).evaluate()) {
      final field = element.widget as EditableText;
      final value = field.controller.text;
      if (value.isEmpty) continue;
      final scrollers = tester.stateList<ScrollableState>(
        find.descendant(
          of: find.byWidget(field),
          matching: find.byType(Scrollable),
        ),
      );
      if (scrollers.any((state) => state.position.maxScrollExtent > 0.5)) {
        _add(TextFault.truncated, value, 'hidden inside its field');
      }
    }
  }

  Rect get _screen {
    final view = tester.view;
    final ratio = view.devicePixelRatio;
    final size = view.physicalSize / ratio;
    return Rect.fromLTRB(
      0,
      view.padding.top / ratio,
      size.width,
      size.height -
          math.max(view.viewInsets.bottom, view.padding.bottom) / ratio,
    );
  }

  void observe() {
    _texts = [];
    _surfaces = [];
    _order = 0;
    _walk(tester.binding.renderViews.first, const _Context());
    final screen = _screen;
    for (final text in _texts) {
      _checkLayout(text);
      if (text.isIcon) continue;
      if (text.lines.any(text.isPainted)) {
        seen.add(text.value.replaceAll('\u200B', ''));
      }
      _checkReach(text, screen);
      if (!text.isTyped) _checkCrowding(text, screen);
    }
    _checkOverlaps(screen);
  }

  List<TextIssue> issues() {
    for (final line in _lines) {
      if (line.readable) continue;
      _add(TextFault.covered, line.value, line.blocker);
    }
    return _found.values.toList()
      ..sort((a, b) => a.toString().compareTo(b.toString()));
  }

  void _add(TextFault fault, String text, [String detail = '']) {
    _found.putIfAbsent(
      '${fault.name}|$text',
      () => TextIssue(fault, text, detail),
    );
  }

  void _walk(RenderObject node, _Context context) {
    if (ignored.contains(node)) return;
    if (node is RenderOffstage && node.offstage) return;
    if (node is RenderOpacity && node.opacity == 0) return;
    if (node is RenderAnimatedOpacity && node.opacity.value == 0) return;

    final order = _order++;
    var next = context;
    if (node is RenderBox && node.hasSize) {
      final rect = _globalRect(node, Offset.zero & node.size);
      final type = node.runtimeType.toString();
      if (node is RenderViewportBase || type == '_RenderSingleChildViewport') {
        final dynamic viewport = node;
        final direction = viewport.axisDirection as AxisDirection;
        final pixels = (viewport.offset as ViewportOffset).pixels;
        final moved = axisDirectionIsReversed(direction) ? -pixels : pixels;
        final clips = [...context.clips, _Clip(rect)];
        next = axisDirectionToAxis(direction) == Axis.horizontal
            ? context.copy(clips: clips, swept: context.swept + moved)
            : context.copy(
                clips: clips,
                layer: node,
                viewport: rect,
                scrolled: context.scrolled + moved,
              );
      } else if (_clipsChildren(node)) {
        next = context.copy(clips: [...context.clips, _Clip(rect)]);
      }
      if (_isPainted(node)) {
        var visible = rect;
        for (final clip in context.clips) {
          visible = visible.intersect(clip.rect);
        }
        if (visible.width > 0 && visible.height > 0) {
          _surfaces.add(_Surface(order, visible, node));
        }
        next = next.copy(surface: rect);
      }
      if (node is RenderParagraph) _addText(order, node, next);
      if (node is RenderEditable) _addTyped(order, node, next);
    }

    void visit(RenderObject child) => _walk(child, next);

    if (node is RenderIndexedStack) {
      var index = 0;
      node.visitChildren((child) {
        if (index++ == node.index) visit(child);
      });
    } else {
      node.visitChildren(visit);
    }
  }

  bool _clipsChildren(RenderObject node) {
    if (node is RenderClipRect) return node.clipBehavior != Clip.none;
    if (node is RenderClipRRect) return node.clipBehavior != Clip.none;
    if (node is RenderClipOval) return node.clipBehavior != Clip.none;
    if (node is RenderClipPath) return node.clipBehavior != Clip.none;
    if (node is RenderPhysicalModel) return node.clipBehavior != Clip.none;
    if (node is RenderPhysicalShape) return node.clipBehavior != Clip.none;
    return false;
  }

  bool _isPainted(RenderObject node) {
    if (node is RenderDecoratedBox) {
      final decoration = node.decoration;
      if (decoration is BoxDecoration) {
        return (decoration.color?.a ?? 0) > 0 ||
            decoration.gradient != null ||
            decoration.image != null;
      }
      if (decoration is ShapeDecoration) {
        return (decoration.color?.a ?? 0) > 0 ||
            decoration.gradient != null ||
            decoration.image != null;
      }
      return false;
    }
    if (node is RenderPhysicalModel) return node.color.a > 0;
    if (node is RenderPhysicalShape) return node.color.a > 0;
    if (node is RenderImage) return node.image != null;
    if (node.runtimeType.toString() == '_RenderColoredBox') {
      final dynamic box = node;
      return (box.color as Color).a > 0;
    }
    return false;
  }

  Rect _globalRect(RenderBox box, Rect local) =>
      MatrixUtils.transformRect(box.getTransformTo(null), local);

  void _addText(int order, RenderParagraph render, _Context context) {
    final plain = render.text.toPlainText(includeSemanticsLabels: false);
    final value = plain.trim();
    if (value.isEmpty) return;
    final family = render.text.style?.fontFamily ?? '';
    final isIcon = family.contains('Icons');

    _texts.add(
      _Text(
        order: order,
        render: render,
        plain: plain,
        value: value,
        isIcon: isIcon,
        lines: _linesOf(render, plain, render.getBoxesForSelection),
        context: context,
        boxesOf: render.getBoxesForSelection,
        fontSize: render.textScaler.scale(render.text.style?.fontSize ?? 14),
        exceededMaxLines: render.didExceedMaxLines,
      ),
    );
  }

  /// What the user typed. A field shows it through its own window, so only the
  /// part inside that window is on screen.
  void _addTyped(int order, RenderEditable render, _Context context) {
    final plain = render.plainText;
    final value = plain.trim();
    if (value.isEmpty) return;
    final oneLine = render.maxLines == 1;
    List<TextBox> boxesOf(TextSelection selection) =>
        _letterBoxes(render, selection);

    _texts.add(
      _Text(
        order: order,
        render: render,
        plain: plain,
        value: value,
        isIcon: false,
        lines: _linesOf(
          render,
          plain,
          boxesOf,
          window: Offset.zero & render.size,
        ),
        context: context,
        boxesOf: boxesOf,
        fontSize: render.textScaler.scale(render.text?.style?.fontSize ?? 14),
        isTyped: true,
        scrollsSideways: oneLine,
        scrollsDown: !oneLine,
      ),
    );
  }

  /// The boxes around the selected letters only. A field widens its own to
  /// make the selection highlight even, past the letters and past the field.
  List<TextBox> _letterBoxes(RenderEditable render, TextSelection selection) {
    final width = render.selectionWidthStyle;
    final height = render.selectionHeightStyle;
    render
      ..selectionWidthStyle = BoxWidthStyle.tight
      ..selectionHeightStyle = BoxHeightStyle.tight;
    final boxes = render.getBoxesForSelection(selection);
    render
      ..selectionWidthStyle = width
      ..selectionHeightStyle = height;
    return boxes;
  }

  /// One box for each line, around its words, in screen coordinates.
  List<Rect> _linesOf(
    RenderBox render,
    String plain,
    List<TextBox> Function(TextSelection) boxesOf, {
    Rect? window,
  }) {
    final boxes = <Rect>[];
    for (final word in RegExp(r'\S+').allMatches(plain)) {
      for (final box in boxesOf(
        TextSelection(baseOffset: word.start, extentOffset: word.end),
      )) {
        final rect = window == null
            ? box.toRect()
            : box.toRect().intersect(window);
        if (rect.width > 0 && rect.height > 0) boxes.add(rect);
      }
    }
    final lines = <Rect>[];
    for (final box in boxes) {
      final at = lines.indexWhere(
        (line) => (line.center.dy - box.center.dy).abs() < box.height / 2,
      );
      if (at < 0) {
        lines.add(box);
      } else {
        lines[at] = lines[at].expandToInclude(box);
      }
    }
    return [for (final line in lines) _globalRect(render, line)];
  }

  void _checkLayout(_Text text) {
    if (text.isIcon) return;
    final size = text.render.size;
    if (text.exceededMaxLines) {
      _add(TextFault.truncated, text.value);
    }
    final plain = text.plain;
    final fontSize = text.fontSize;
    // A word may break after a hyphen or slash, or before a dot that the app
    // marked as a break point; an email address has nowhere else to break.
    // Whether a marked dot was right to use is checked after this.
    for (final word in RegExp(
      r'(?:[^\s\-/–—\u200B]|\u200B(?!\.))+',
    ).allMatches(plain)) {
      final boxes = text.boxesOf(
        TextSelection(baseOffset: word.start, extentOffset: word.end),
      );
      for (final box in boxes) {
        final rect = box.toRect();
        // A line may be taller than its box by the empty space around the
        // letters without losing any of them.
        final leading = math.max(1.0, (rect.height - fontSize) / 2);
        // Past an edge a field can scroll to is reported as hidden instead.
        if (!text.scrollsSideways && rect.right > size.width + 1 ||
            !text.scrollsDown && rect.bottom > size.height + leading) {
          _add(
            TextFault.clipped,
            text.value,
            'box ${size.width.round()}x${size.height.round()}',
          );
        }
      }
      if (word[0]!.contains('@') || boxes.length < 2) continue;
      final first = boxes.first.toRect();
      if (boxes.any((box) => box.top - first.top > first.height / 2)) {
        _add(TextFault.brokenWord, text.value, word[0]!);
      }
    }
    // The break point before a dot is for a word wider than the line only. A
    // line may also end after a hyphen or slash that a letter follows, so what
    // stands on each side of one is a word of its own here.
    for (final word in RegExp(
      r'(?:[^\s\-/–—]|[\-/–—](?!\p{L}))+',
      unicode: true,
    ).allMatches(plain)) {
      if (!word[0]!.contains('\u200B.')) continue;
      final boxes = text.boxesOf(
        TextSelection(baseOffset: word.start, extentOffset: word.end),
      );
      if (boxes.length < 2) continue;
      final first = boxes.first.toRect();
      final width = boxes.fold(0.0, (sum, box) => sum + box.toRect().width);
      if (width <= text.render.constraints.maxWidth &&
          boxes.any((box) => box.top - first.top > first.height / 2)) {
        _add(TextFault.brokenWord, text.value, word[0]!);
      }
    }
  }

  void _checkReach(_Text text, Rect screen) {
    for (var index = 0; index < text.lines.length; index++) {
      final line = text.lines[index];
      if (!text.isPainted(line)) continue;
      // Read from part way down, a line that starts higher up is never brought
      // into view whole, which says nothing about it.
      final viewport = text.context.viewport;
      if (from != null &&
          viewport != null &&
          line.top + text.context.scrolled < viewport.top + from!) {
        continue;
      }
      final place = line.topLeft.translate(
        text.context.swept,
        text.context.scrolled,
      );
      var record = _lines.cast<_Line?>().firstWhere(
        (other) =>
            other!.value == text.value &&
            other.index == index &&
            (other.place - place).distance < 3,
        orElse: () => null,
      );
      if (record == null) {
        record = _Line(text.value, index, place);
        _lines.add(record);
      }
      if (record.readable) continue;
      final blocker = _blockerOf(text, line, screen);
      if (blocker == null) {
        record.readable = true;
      } else if (blocker != _offScreen || record.blocker.isEmpty) {
        // Keep the reason seen while the line was in view.
        record.blocker = blocker;
      }
    }
  }

  String? _blockerOf(_Text text, Rect line, Rect screen) {
    // Line boxes carry some leading above and below the letters.
    final ink = Rect.fromLTRB(
      line.left + 1,
      line.top + 2,
      line.right - 1,
      line.bottom - 2,
    );
    bool inside(Rect bounds) =>
        ink.top >= bounds.top &&
        ink.bottom <= bounds.bottom &&
        ink.left >= bounds.left &&
        ink.right <= bounds.right;

    final context = text.context;
    if (!inside(screen)) return _offScreen;
    for (final clip in context.clips) {
      if (!inside(clip.rect)) {
        return 'cut off by its container ${_describe(clip.rect)}';
      }
    }
    for (final surface in _surfaces) {
      if (surface.order <= text.order) continue;
      final shared = surface.rect.intersect(ink);
      if (shared.width <= 1 || shared.height <= 1) continue;
      if (_isWithin(surface.render, text.render)) continue;
      return 'under a box at ${_describe(surface.rect)}';
    }
    return null;
  }

  void _checkCrowding(_Text text, Rect screen) {
    final surface = text.context.surface;
    if (surface == null || surface.width >= screen.width - 1) return;
    for (final line in text.lines.where(text.isPainted)) {
      final left = line.left - surface.left;
      final right = surface.right - line.right;
      if (left < 4 || right < 4) {
        _add(
          TextFault.crowded,
          text.value,
          '${left.toStringAsFixed(1)} left, ${right.toStringAsFixed(1)} right '
          'of a ${surface.width.round()} wide box',
        );
      }
    }
  }

  void _checkOverlaps(Rect screen) {
    for (var i = 0; i < _texts.length; i++) {
      final a = _texts[i];
      for (var j = i + 1; j < _texts.length; j++) {
        final b = _texts[j];
        if (a.isIcon && b.isIcon) continue;
        if (a.context.layer != b.context.layer) continue;
        if (_isWithin(b.render, a.render)) continue;
        final hit = _shown(a).any(
          (first) => _shown(b).any((second) {
            final shared = first.intersect(second);
            return shared.width > 1 &&
                shared.height > 3 &&
                shared.overlaps(screen);
          }),
        );
        if (!hit) continue;
        final label = a.isIcon ? b.value : a.value;
        final other = a.isIcon || b.isIcon ? 'an icon' : b.value;
        _add(TextFault.overlap, label, 'with $other');
      }
    }
  }

  /// The parts of its lines that are not clipped away: what a row has scrolled
  /// past its edge is not drawn over its neighbours.
  Iterable<Rect> _shown(_Text text) => text.lines
      .where(text.isPainted)
      .map(
        (line) => text.context.clips.fold(
          line,
          (shown, clip) => shown.intersect(clip.rect),
        ),
      );

  bool _isWithin(RenderObject child, RenderObject parent) {
    RenderObject? node = child.parent;
    while (node != null) {
      if (node == parent) return true;
      node = node.parent;
    }
    return false;
  }

  String _describe(Rect rect) =>
      '${rect.left.round()},${rect.top.round()} '
      '${rect.width.round()}x${rect.height.round()}';
}
