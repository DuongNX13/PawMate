import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';
import 'package:pawmate_mobile/core/media/image_picker_service.dart';

const _jpeg = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0];
const _png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
final _webp = Uint8List.fromList('RIFF\x00\x00\x00\x00WEBP'.codeUnits);
final _heic = Uint8List.fromList('\x00\x00\x00\x18ftypheic'.codeUnits);

void main() {
  late Directory folder;
  setUp(() => folder = Directory.systemTemp.createTempSync('pick_photo'));
  tearDown(() => folder.deleteSync(recursive: true));

  Future<XFile?> pick(String name, List<int> bytes) {
    final file = File('${folder.path}/$name')..writeAsBytesSync(bytes);
    return _Picker(XFile(file.path)).pickPhoto();
  }

  test('asks for a photo small enough to upload', () async {
    final picker = _Picker(null);

    expect(await picker.pickPhoto(), isNull);
    expect(picker.source, ImageSource.gallery);
    expect(picker.maxWidth, 1600);
    expect(picker.maxHeight, 1600);
    expect(picker.imageQuality, 82);
  });

  // The picker keeps the old name when it turns a photo into JPEG.
  for (final name in ['a.heic', 'a.webp', 'a.png', 'a']) {
    test('names a JPEG stored as "$name" by its content', () async {
      final photo = await pick(name, _jpeg);

      expect(photo!.path, endsWith('a.jpg'));
      expect(await photo.readAsBytes(), _jpeg);
    });
  }

  test('names a PNG stored as .heic by its content', () async {
    expect((await pick('a.heic', _png))!.path, endsWith('a.png'));
  });

  test('keeps the file when the name already matches', () async {
    expect((await pick('a.JPEG', _jpeg))!.path, endsWith('a.JPEG'));
    expect((await pick('b.png', _png))!.path, endsWith('b.png'));
    expect((await pick('c.webp', _webp))!.path, endsWith('c.webp'));
  });

  test('leaves a format it cannot upload for the form to refuse', () async {
    expect((await pick('a.heic', _heic))!.path, endsWith('a.heic'));
  });

  test('every screen picks photos through pickPhoto', () {
    final direct = Directory('lib')
        .listSync(recursive: true)
        .whereType<File>()
        .where((file) => file.path.endsWith('.dart'))
        .where((file) => !file.path.endsWith('image_picker_service.dart'))
        .where((file) => file.readAsStringSync().contains('picker.pickImage('))
        .map((file) => file.path);

    expect(direct, isEmpty);
  });
}

class _Picker extends ImagePicker {
  _Picker(this.photo);
  final XFile? photo;
  ImageSource? source;
  double? maxWidth;
  double? maxHeight;
  int? imageQuality;

  @override
  Future<XFile?> pickImage({
    required ImageSource source,
    double? maxWidth,
    double? maxHeight,
    int? imageQuality,
    CameraDevice preferredCameraDevice = CameraDevice.rear,
    bool requestFullMetadata = true,
  }) async {
    this.source = source;
    this.maxWidth = maxWidth;
    this.maxHeight = maxHeight;
    this.imageQuality = imageQuality;
    return photo;
  }
}
