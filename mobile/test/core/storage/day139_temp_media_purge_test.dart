import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/core/storage/local_user_data_purger.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Day 139: photos picked for a chat or onboarding draft are copied into the
// app's temp folder and outlived the purge of the draft that pointed at them.
void main() {
  late Directory sandbox;
  late Directory temp;

  setUp(() async {
    sandbox = await Directory.systemTemp.createTemp('d139-');
    temp = await Directory('${sandbox.path}/cache').create();
  });

  tearDown(() => sandbox.delete(recursive: true));

  File fileIn(Directory dir, String name) =>
      File('${dir.path}/$name')..writeAsBytesSync([1, 2, 3]);

  test('purge deletes draft photos inside the temp folder only', () async {
    final chatPhoto = fileIn(temp, 'chat.jpg');
    final onboardingPhoto = fileIn(temp, 'pet.jpg');
    final outside = fileIn(sandbox, 'gallery.jpg');
    SharedPreferences.setMockInitialValues({
      'pawmate.adoption.chat.v1.x': jsonEncode({
        'body': '',
        'media': [
          {
            'localId': '1',
            'path': chatPhoto.path,
            'mimeType': 'image/jpeg',
            'sizeBytes': 3,
          },
          {
            'localId': '2',
            'path': outside.path,
            'mimeType': 'image/jpeg',
            'sizeBytes': 3,
          },
          {
            'localId': '3',
            'path': '${temp.path}/../gallery.jpg',
            'mimeType': 'image/jpeg',
            'sizeBytes': 3,
          },
        ],
      }),
      'onboardingDraftPhotoPath': onboardingPhoto.path,
    });

    await SharedPreferencesLocalUserDataPurger(
      tempRoots: () async => [temp],
    ).purge();

    expect(chatPhoto.existsSync(), isFalse);
    expect(onboardingPhoto.existsSync(), isFalse);
    expect(outside.existsSync(), isTrue);
  });

  test(
    'a broken draft or missing temp folder never blocks the purge',
    () async {
      SharedPreferences.setMockInitialValues({
        'pawmate.adoption.chat.v1.x': 'not json',
        'onboardingDraftPhotoPath': '${temp.path}/gone.jpg',
      });

      await SharedPreferencesLocalUserDataPurger(
        tempRoots: () async => throw StateError('no platform'),
      ).purge();

      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getKeys(), isEmpty);
    },
  );
}
