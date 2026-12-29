import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';

final imagePickerProvider = Provider<ImagePicker>((ref) {
  return ImagePicker();
});

const _maxPhotoSide = 1600.0;
const _photoQuality = 82;
const _signatureLength = 12;

extension PhotoPicker on ImagePicker {
  /// Picks a gallery photo ready to upload: phone photos are often larger than
  /// the server accepts, so the picker shrinks them first.
  Future<XFile?> pickPhoto() async {
    final photo = await pickImage(
      source: ImageSource.gallery,
      maxWidth: _maxPhotoSide,
      maxHeight: _maxPhotoSide,
      imageQuality: _photoQuality,
    );
    return photo == null ? null : _nameByContent(photo);
  }
}

/// The picker writes JPEG (or PNG) when it shrinks a photo but keeps the old
/// name, such as .heic or .webp. The upload type comes from the name, so a
/// wrong one makes the server refuse the photo.
XFile _nameByContent(XFile photo) {
  try {
    final file = File(photo.path);
    if (!file.existsSync()) return photo;
    final extension = _extensionOf(_readSignature(file));
    final name = file.uri.pathSegments.last;
    final dot = name.lastIndexOf('.');
    final current = dot < 0 ? '' : name.substring(dot + 1).toLowerCase();
    if (extension == null ||
        extension == current ||
        (extension == 'jpg' && current == 'jpeg')) {
      return photo;
    }
    final base = dot < 0 ? name : name.substring(0, dot);
    return XFile(file.renameSync('${file.parent.path}/$base.$extension').path);
  } on FileSystemException {
    return photo;
  }
}

Uint8List _readSignature(File file) {
  final reader = file.openSync();
  try {
    return reader.readSync(_signatureLength);
  } finally {
    reader.closeSync();
  }
}

String? _extensionOf(Uint8List signature) {
  final text = String.fromCharCodes(signature);
  if (text.startsWith('\xff\xd8\xff')) return 'jpg';
  if (text.startsWith('\x89PNG\r\n\x1a\n')) return 'png';
  if (text.startsWith('RIFF') && text.endsWith('WEBP')) return 'webp';
  return null;
}
