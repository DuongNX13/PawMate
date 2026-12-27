import 'package:flutter/widgets.dart';

/// Narrow phones and enlarged text need layouts that wrap. From 390 dp up at
/// the default text size the screens keep the layout they were designed with.
bool needsRoomyText(BuildContext context) =>
    MediaQuery.sizeOf(context).width < 390 ||
    MediaQuery.textScalerOf(context).scale(1) > 1;

/// Lets a web address inside a name, such as "Longkhanhpets.com", wrap before
/// its dot instead of in the middle of a word. Screen readers should still be
/// given the original text.
String breakBeforeDots(String text) => text.replaceAllMapped(
  RegExp(r'(\p{L})\.(?=\p{L})', unicode: true),
  (match) => '${match[1]}\u200B.',
);

/// Whether a [Text] drawing [text] with [style] in [maxWidth] would need more
/// than [maxLines].
bool exceedsLines(
  BuildContext context,
  String text,
  TextStyle style, {
  required int maxLines,
  required double maxWidth,
}) {
  final painter = TextPainter(
    text: TextSpan(
      text: text,
      style: DefaultTextStyle.of(context).style.merge(style),
    ),
    textDirection: Directionality.of(context),
    textScaler: MediaQuery.textScalerOf(context),
    maxLines: maxLines,
  )..layout(maxWidth: maxWidth);
  final exceeds = painter.didExceedMaxLines;
  painter.dispose();
  return exceeds;
}

/// The width of the widest word of [text]. A [Text] given less room than this
/// breaks that word in the middle.
double longestWordWidth(BuildContext context, String text, TextStyle style) {
  var widest = 0.0;
  for (final word in text.split(RegExp(r'[\s\u200B]+'))) {
    final width = singleLineWidth(context, word, style);
    if (width > widest) widest = width;
  }
  return widest;
}

/// The width [text] takes on one line when a [Text] draws it with [style].
double singleLineWidth(BuildContext context, String text, TextStyle style) {
  final painter = TextPainter(
    text: TextSpan(
      text: text,
      style: DefaultTextStyle.of(context).style.merge(style),
    ),
    textDirection: Directionality.of(context),
    textScaler: MediaQuery.textScalerOf(context),
    maxLines: 1,
  )..layout();
  final width = painter.width;
  painter.dispose();
  return width;
}
