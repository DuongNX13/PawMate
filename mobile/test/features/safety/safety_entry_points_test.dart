import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/ui_test_helpers.dart';
import '../../visual/day55_adoption_request_chat_golden_test.dart' as chat;

void main() {
  setUpAll(loadPawMateTestFonts);

  testWidgets('the chat offers to report or block', (tester) async {
    await chat.pumpDay118Chat(tester, const Size(390, 844));

    await tester.tap(find.byKey(const Key('adoption-chat-options')));
    await tester.pumpAndSettle();

    expect(find.text('Báo cáo'), findsOneWidget);
    expect(find.text('Chặn người này'), findsOneWidget);
  });
}
