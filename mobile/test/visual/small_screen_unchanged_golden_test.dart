// The small screen fixes must leave the design size alone: at 390x844 with
// text at 100% each screen looks exactly as it did before them.
import 'package:flutter_test/flutter_test.dart';

import '../test_support/small_screen_fixtures.dart';
import '../test_support/small_screen_harness.dart';

typedef _Pump = Future<void> Function(WidgetTester);

final Map<String, _Pump> _screens = {
  'vet-list': (t) => pumpVetList(t, designScreen),
  'vet-list-empty': (t) =>
      pumpVetList(t, designScreen, state: VetListState.empty),
  'rescue-create': (t) =>
      pumpRescueCreate(t, designScreen, form: RescueForm.filled),
  'rescue-create-blank': (t) => pumpRescueCreate(t, designScreen),
  'profile': (t) => pumpProfile(t, designScreen),
  'add-health-event': (t) => pumpAddHealthEvent(t, designScreen),
  'add-health-event-filled': (t) =>
      pumpAddHealthEvent(t, designScreen, form: HealthForm.filled),
  'rescue-map': (t) => pumpRescueMap(t, designScreen),
  'rescue-map-selected': (t) =>
      pumpRescueMap(t, designScreen, view: RescueMapView.selected),
  'adoption-profile': (t) => pumpAdoptionProfile(t, designScreen),
  'adoption-profile-owner': (t) =>
      pumpAdoptionProfile(t, designScreen, view: AdoptionView.owner),
};

void main() {
  for (final entry in _screens.entries) {
    testWidgets('${entry.key} looks as before at the design size', (
      tester,
    ) async {
      await entry.value(tester);
      await expectLater(
        find.byKey(screenshotKey),
        matchesGoldenFile('goldens/small_screen/${entry.key}-top.png'),
      );

      await scrollToEnd(tester);
      await expectLater(
        find.byKey(screenshotKey),
        matchesGoldenFile('goldens/small_screen/${entry.key}-end.png'),
      );
    });
  }
}
