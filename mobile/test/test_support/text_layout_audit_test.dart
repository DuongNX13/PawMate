import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'text_layout_audit.dart';
import 'ui_test_helpers.dart';

// The audit guards the small screen tests, so each fault it claims to find is
// shown to it on purpose, next to the closest layout that is fine.
void main() {
  testWidgets('passes text that fits', (tester) async {
    await _pump(
      tester,
      ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          Text('Phòng khám gần bạn', style: _style),
          Text('Một dòng thứ hai dài hơn và được xuống dòng', style: _style),
        ],
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds an ellipsis', (tester) async {
    await _pump(
      tester,
      const Center(
        child: SizedBox(
          width: 90,
          child: Text(
            'Phòng khám thú cưng',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: _style,
          ),
        ),
      ),
    );

    expect(await _faults(tester), contains(TextFault.truncated));
  });

  testWidgets('finds typed text that a one line field hides', (tester) async {
    final typed = TextEditingController(text: 'Công Chúa Bông Xù Đáng Yêu');
    addTearDown(typed.dispose);
    await _pump(
      tester,
      Center(
        child: SizedBox(width: 120, child: TextField(controller: typed)),
      ),
    );

    expect(await _faults(tester), contains(TextFault.truncated));
  });

  testWidgets('passes a field that wraps what was typed', (tester) async {
    final typed = TextEditingController(text: 'Công Chúa Bông Xù Đáng Yêu');
    addTearDown(typed.dispose);
    await _pump(
      tester,
      Center(
        child: SizedBox(
          width: 120,
          child: TextField(controller: typed, minLines: 1, maxLines: 8),
        ),
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds lines pushed out of a box of fixed height', (
    tester,
  ) async {
    await _pump(
      tester,
      const Center(
        child: SizedBox(
          width: 100,
          height: 20,
          child: Text('gửi yêu cầu nhận nuôi', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), contains(TextFault.clipped));
  });

  testWidgets('finds a line running out of the side of its box', (
    tester,
  ) async {
    await _pump(
      tester,
      const Align(
        alignment: Alignment.topLeft,
        child: SizedBox(
          width: 60,
          child: Text('Phòng khám thú cưng', softWrap: false, style: _style),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.clipped});
  });

  testWidgets('finds text cut off by the box around it', (tester) async {
    await _pump(
      tester,
      const Align(
        alignment: Alignment.topLeft,
        child: SizedBox(
          width: 100,
          height: 40,
          child: ClipRect(
            child: OverflowBox(
              alignment: Alignment.topLeft,
              maxWidth: 300,
              child: Text('Xin chào bạn nhỏ', style: _style),
            ),
          ),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.covered});
  });

  testWidgets('passes a line with something painted inside it', (tester) async {
    await _pump(
      tester,
      const Center(
        child: Text.rich(
          TextSpan(
            style: _style,
            children: [
              TextSpan(text: 'Trạng thái '),
              WidgetSpan(
                child: ColoredBox(
                  color: Colors.green,
                  child: SizedBox(width: 12, height: 12),
                ),
              ),
              TextSpan(text: ' mở cửa'),
            ],
          ),
        ),
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('lets one icon sit on another', (tester) async {
    await _pump(
      tester,
      const Stack(
        children: [
          Positioned(left: 20, top: 100, child: Icon(Icons.pets, size: 40)),
          Positioned(
            left: 40,
            top: 120,
            child: Icon(Icons.check_circle, size: 20),
          ),
        ],
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds a word split across lines', (tester) async {
    await _pump(
      tester,
      const Center(
        child: SizedBox(width: 60, child: Text('Longkhanh', style: _style)),
      ),
    );

    expect(await _faults(tester), {TextFault.brokenWord});
  });

  testWidgets('lets an address wrap before a dot marked as a break', (
    tester,
  ) async {
    await _pump(
      tester,
      const Center(
        child: SizedBox(
          width: 160,
          child: Text('Longkhanh\u200B.com', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds an address split at its dot though a line holds it', (
    tester,
  ) async {
    // The address is 208 wide, so it could have moved down whole.
    await _pump(
      tester,
      const Center(
        child: SizedBox(
          width: 240,
          child: Text('Vet Longkhanh\u200B.com', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.brokenWord});
  });

  testWidgets('reads what follows a hyphen as a word of its own', (
    tester,
  ) async {
    // "Longkhanh.com" is 208 wide, and the line may end after "Pet-".
    await _pump(
      tester,
      const Center(
        child: SizedBox(
          width: 230,
          child: Text('Pet-Longkhanh\u200B.com', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.brokenWord});
  });

  testWidgets('finds a word split at a mark that is not before a dot', (
    tester,
  ) async {
    await _pump(
      tester,
      const Center(
        child: SizedBox(
          width: 80,
          child: Text('Long\u200Bkhanh', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.brokenWord});
  });

  testWidgets('lets a long email wrap anywhere', (tester) async {
    await _pump(
      tester,
      const Center(
        child: SizedBox(
          width: 60,
          child: Text('hongphuong@pawmate.test', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds two texts drawn on each other', (tester) async {
    await _pump(
      tester,
      const Stack(
        children: [
          Positioned(left: 20, top: 100, child: Text('Xem', style: _style)),
          Positioned(left: 30, top: 104, child: Text('Phòng', style: _style)),
        ],
      ),
    );

    expect(await _faults(tester), {TextFault.overlap});
  });

  testWidgets('finds a label sitting on text', (tester) async {
    await _pump(
      tester,
      Stack(
        children: [
          const Positioned(
            left: 20,
            top: 100,
            child: Text('Xem trên bản đồ', style: _style),
          ),
          Positioned(
            left: 120,
            top: 96,
            child: Container(width: 100, height: 40, color: Colors.white),
          ),
        ],
      ),
    );

    expect(await _faults(tester), {TextFault.covered});
  });

  testWidgets('finds a title under a bar that never moves', (tester) async {
    await _pump(
      tester,
      Stack(
        children: [
          const Positioned(
            left: 20,
            top: 80,
            child: Text('Bản đồ cứu hộ', style: _style),
          ),
          Positioned(
            left: 0,
            right: 0,
            top: 88,
            child: Material(
              color: Colors.white,
              child: const SizedBox(height: 56),
            ),
          ),
        ],
      ),
    );

    expect(await _faults(tester), {TextFault.covered});
  });

  testWidgets('finds text left under a floating button at the end of a list', (
    tester,
  ) async {
    await _pump(tester, _listWithButton(bottomSpace: 0));

    expect(await _faults(tester), {TextFault.covered});
  });

  testWidgets('passes text that can be scrolled out from under a button', (
    tester,
  ) async {
    await _pump(tester, _listWithButton(bottomSpace: 100));

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds text outside the screen', (tester) async {
    await _pump(
      tester,
      const Stack(
        children: [
          Positioned(left: 330, top: 100, child: Text('Khác', style: _style)),
        ],
      ),
    );

    expect(await _faults(tester), {TextFault.covered});
  });

  testWidgets('passes a filled field built ahead of time below the fold', (
    tester,
  ) async {
    await _pump(
      tester,
      ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          SizedBox(height: 600),
          // Its label is drawn small on the border, but only once painted.
          InputDecorator(
            decoration: InputDecoration(
              labelText: 'Thời gian thất lạc',
              border: OutlineInputBorder(),
            ),
            child: Text('09:30', style: _style),
          ),
        ],
      ),
    );

    expect(await auditText(tester), isEmpty);
  });

  testWidgets('lets a row that scrolls sideways show items partly', (
    tester,
  ) async {
    await _pump(
      tester,
      SizedBox(
        height: 40,
        child: ListView(
          scrollDirection: Axis.horizontal,
          children: const [
            SizedBox(width: 300, child: Text('Tất cả', style: _style)),
            Text('Đang mở cửa', style: _style),
          ],
        ),
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds text running into the edge of its pill', (tester) async {
    await _pump(
      tester,
      const Center(
        child: Material(
          color: Colors.white,
          shape: StadiumBorder(),
          child: Text('Khác', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.crowded});
  });

  testWidgets('does not read hidden or ignored text', (tester) async {
    await _pump(
      tester,
      const Stack(
        children: [
          Opacity(opacity: 0, child: Text('Ẩn đi', style: _style)),
          Offstage(child: Text('Cất đi', style: _style)),
          KeyedSubtree(
            key: Key('map'),
            child: Text('Tên đường trên bản đồ', style: _style),
          ),
          Text('Ở trên', style: _style),
        ],
      ),
    );

    expect(
      await auditText(tester, ignore: find.byKey(const Key('map'))),
      isEmpty,
    );
  });

  // What is typed into a field is checked like any other text.

  testWidgets('finds a typed word split across lines', (tester) async {
    await _pump(
      tester,
      Center(
        child: SizedBox(
          width: 100,
          child: TextField(
            controller: _typed('Longkhanh'),
            minLines: 1,
            maxLines: 8,
          ),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.brokenWord});
  });

  testWidgets('finds typed text with a box painted over it', (tester) async {
    await _pump(
      tester,
      Stack(
        children: [
          _fieldAt(20, 100, 'Bưởi'),
          const Positioned.fill(child: ColoredBox(color: Colors.white)),
        ],
      ),
    );

    expect(await _faults(tester), {TextFault.covered});
  });

  testWidgets('finds typed text with a label drawn on it', (tester) async {
    await _pump(
      tester,
      Stack(
        children: [
          _fieldAt(20, 100, 'Bưởi'),
          const Positioned(
            left: 30,
            top: 104,
            child: Text('Mochi', style: _style),
          ),
        ],
      ),
    );

    expect(await _faults(tester), {TextFault.overlap});
  });

  testWidgets('finds typed text cut by a field that is too low', (
    tester,
  ) async {
    await _pump(
      tester,
      Center(
        child: SizedBox(
          width: 200,
          height: 10,
          child: TextField(
            controller: _typed('Bưởi'),
            style: _style,
            decoration: const InputDecoration.collapsed(hintText: ''),
          ),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.clipped});
  });

  testWidgets('finds typed text behind the edge of its container', (
    tester,
  ) async {
    await _pump(
      tester,
      Align(
        alignment: Alignment.topLeft,
        child: SizedBox(
          width: 40,
          height: 40,
          child: ClipRect(
            child: OverflowBox(
              alignment: Alignment.topLeft,
              maxWidth: 200,
              child: TextField(
                controller: _typed('Công Chúa'),
                style: _style,
                decoration: const InputDecoration.collapsed(hintText: ''),
              ),
            ),
          ),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.covered});
  });

  // Rows that scroll sideways.

  testWidgets('reads a sideways row to its far end', (tester) async {
    await _pump(tester, _longRow(last: _shortened));

    expect(await _faults(tester), {TextFault.truncated});
  });

  testWidgets('reads a sideways row far down the page', (tester) async {
    await _pump(
      tester,
      ListView(
        children: [
          const SizedBox(height: 1500),
          _longRow(last: _shortened),
        ],
      ),
    );

    expect(await _faults(tester), {TextFault.truncated});
  });

  testWidgets('passes a readable row just below the fold', (tester) async {
    await _pump(
      tester,
      ListView(
        children: [
          const SizedBox(height: 600),
          _longRow(last: const Text('Hết', style: _style)),
          const SizedBox(height: 600),
        ],
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('finds a line wider than its sideways row', (tester) async {
    await _pump(
      tester,
      const SizedBox(
        height: 40,
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Text('Một dòng dài hơn cả màn hình điện thoại', style: _style),
        ),
      ),
    );

    expect(await _faults(tester), {TextFault.covered});
  });

  testWidgets('passes a sideways row beside a label', (tester) async {
    await _pump(
      tester,
      Row(
        children: [
          const Text('Lọc', style: _style),
          const SizedBox(width: 8),
          Expanded(
            child: _longRow(last: const Text('Hết', style: _style)),
          ),
        ],
      ),
    );

    expect(await _faults(tester), isEmpty);
  });

  testWidgets('leaves every scroller where it was', (tester) async {
    await _pump(
      tester,
      ListView(
        children: [
          // On screen but low, so reading the row has to move the page.
          const SizedBox(height: 460),
          _longRow(last: const Text('Hết', style: _style)),
          const SizedBox(height: 600),
        ],
      ),
    );

    await auditText(tester);

    expect(
      tester
          .stateList<ScrollableState>(find.byType(Scrollable))
          .map((state) => state.position.pixels),
      everyElement(0),
    );
  });
}

const _style = TextStyle(fontSize: 16, height: 1.5);

const _shortened = Text(
  'Cuối hàng',
  maxLines: 1,
  overflow: TextOverflow.ellipsis,
  style: _style,
);

TextEditingController _typed(String text) {
  final controller = TextEditingController(text: text);
  addTearDown(controller.dispose);
  return controller;
}

Widget _fieldAt(double left, double top, String text) => Positioned(
  left: left,
  top: top,
  width: 200,
  child: TextField(
    controller: _typed(text),
    style: _style,
    decoration: const InputDecoration.collapsed(hintText: ''),
  ),
);

/// Fifty items of which only the first and the last carry text.
Widget _longRow({required Widget last}) => SizedBox(
  height: 40,
  child: ListView.builder(
    scrollDirection: Axis.horizontal,
    itemCount: 50,
    itemBuilder: (context, index) => SizedBox(
      width: 100,
      child: switch (index) {
        0 => const Text('Đầu', style: _style),
        49 => last,
        _ => Text('${index + 1}', style: _style),
      },
    ),
  ),
);

Widget _listWithButton({required double bottomSpace}) {
  return Scaffold(
    floatingActionButton: FloatingActionButton(
      onPressed: () {},
      child: const Icon(Icons.add),
    ),
    body: ListView(
      padding: EdgeInsets.only(bottom: bottomSpace),
      children: [
        const SizedBox(height: 700),
        Align(
          alignment: Alignment.centerRight,
          child: Text('Cài đặt', style: _style),
        ),
      ],
    ),
  );
}

Future<void> _pump(WidgetTester tester, Widget body) async {
  await setTestViewport(tester, size: const Size(320, 568));
  await tester.pumpWidget(
    MaterialApp(home: body is Scaffold ? body : Scaffold(body: body)),
  );
  await tester.pumpAndSettle();
}

Future<Set<TextFault>> _faults(WidgetTester tester) async => {
  for (final issue in await auditText(tester)) issue.fault,
};
