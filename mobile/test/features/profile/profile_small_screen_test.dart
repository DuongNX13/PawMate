// BUG-068: the profile on small phones and with large text.
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final state in ProfileState.values) {
      testWidgets('every text can be read, ${state.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpProfile(tester, screen, state: state);

        await expectAllTextReadable(tester);
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpProfile(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }
}
