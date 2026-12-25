import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../visual/day23_vet_finder_golden_test.dart' as map;

void main() {
  testWidgets('BUG-051 the map with results links to the list', (tester) async {
    await map.pumpDay118VetMap(tester, const Size(390, 844));

    expect(find.byKey(const Key('vet-map-open-list')), findsOneWidget);
  });

  testWidgets('BUG-046 the clinic info button is 48 dp', (tester) async {
    await map.pumpDay118VetMap(tester, const Size(390, 844));

    final size = tester.getSize(find.byKey(const Key('vet-map-info-button')));
    expect(size.shortestSide, greaterThanOrEqualTo(48));
  });
}
