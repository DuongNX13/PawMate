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
}

const _style = TextStyle(fontSize: 16, height: 1.5);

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
