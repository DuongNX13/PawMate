import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/app_scope.dart';

void main() {
  testWidgets('a failed load shows its error at once and does not repeat', (
    tester,
  ) async {
    var loads = 0;
    final failing = FutureProvider<int>((ref) async {
      loads += 1;
      throw Exception('offline');
    });

    await tester.pumpWidget(
      AppScope(
        child: Consumer(
          builder: (_, ref, _) => Text(
            ref
                .watch(failing)
                .when(
                  data: (_) => 'data',
                  error: (_, _) => 'error',
                  loading: () => 'loading',
                ),
            textDirection: TextDirection.ltr,
          ),
        ),
      ),
    );
    await tester.pump();
    expect(find.text('error'), findsOneWidget);

    await tester.pump(const Duration(minutes: 2));
    expect(loads, 1);
  });
}
