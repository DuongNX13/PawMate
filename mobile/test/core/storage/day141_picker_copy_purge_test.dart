import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/core/storage/local_user_data_purger.dart';
import 'package:shared_preferences/shared_preferences.dart';

// D141-02: image_picker copies every picked photo into cache/<uuid>/. A pet
// photo is not referenced by any draft, so the copy outlived logout and the
// next account on the phone inherited it.
void main() {
  late Directory sandbox;
  late Directory temp;

  setUp(() async {
    sandbox = await Directory.systemTemp.createTemp('d141-');
    temp = await Directory('${sandbox.path}/cache').create();
  });

  tearDown(() => sandbox.delete(recursive: true));

  test('purge removes unreferenced picker copies but keeps the temp folder', () async {
    final pickerDir = await Directory('${temp.path}/209da643').create();
    final copy = File('${pickerDir.path}/1000000104.jpg')
      ..writeAsBytesSync([1, 2, 3]);
    final outside = File('${sandbox.path}/gallery.jpg')
      ..writeAsBytesSync([1, 2, 3]);
    SharedPreferences.setMockInitialValues({});

    await SharedPreferencesLocalUserDataPurger(
      tempRoots: () async => [temp],
    ).purge();
    await _settle(() => copy.existsSync());

    expect(copy.existsSync(), isFalse);
    expect(pickerDir.existsSync(), isFalse);
    expect(temp.existsSync(), isTrue);
    expect(outside.existsSync(), isTrue);
  });
}

// Temp cleanup runs in the background after purge() returns.
Future<void> _settle(bool Function() stillThere) async {
  for (var i = 0; i < 50 && stillThere(); i++) {
    await Future<void>.delayed(const Duration(milliseconds: 20));
  }
}
