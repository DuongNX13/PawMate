import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';
import 'package:pawmate_mobile/core/widgets/pawmate_bottom_nav.dart';

Future<double> _navHeight(WidgetTester t, double bottomInset) async {
  await t.pumpWidget(
    MaterialApp(
      theme: AppTheme.light(),
      home: MediaQuery(
        data: MediaQueryData(
          size: const Size(390, 844),
          padding: EdgeInsets.only(bottom: bottomInset),
          viewPadding: EdgeInsets.only(bottom: bottomInset),
        ),
        child: Scaffold(
          bottomNavigationBar: PawMateBottomNav(
            currentRoute: '/pets',
            onDestinationSelected: (_) {},
          ),
        ),
      ),
    ),
  );
  return t.getSize(find.byType(PawMateBottomNav)).height;
}

void main() {
  const bar = AppControlSize.bottomNavHeight;

  testWidgets('iOS home indicator inset shrinks to a 20pt strip', (t) async {
    expect(await _navHeight(t, 34), bar + 20);
  });

  testWidgets('small Android gesture inset is kept as is', (t) async {
    expect(await _navHeight(t, 16), bar + 16);
  });

  testWidgets('Android three-button bar keeps its full inset', (t) async {
    expect(await _navHeight(t, 48), bar + 48);
  });

  testWidgets('no inset adds no space', (t) async {
    expect(await _navHeight(t, 0), bar);
  });
}
