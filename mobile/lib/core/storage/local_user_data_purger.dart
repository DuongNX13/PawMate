import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Removes account-owned data kept on the device when a session ends, so the
/// next account on the same phone never inherits it (Day 139 policy).
abstract interface class LocalUserDataPurger {
  Future<void> purge();
}

/// Bumped on every purge. Writes queued before a purge compare against it and
/// drop themselves, so a late save cannot bring a purged draft back.
abstract final class LocalUserDataEpoch {
  static int _value = 0;

  static int get current => _value;

  static void advance() => _value += 1;
}

/// Folders that image_picker copies picked photos into: the platform cache
/// directory, plus the iOS sandbox `tmp` folder it uses instead.
Future<List<Directory>> defaultDraftMediaRoots() async {
  final cache = await getTemporaryDirectory();
  final documents = await getApplicationDocumentsDirectory();
  return [cache, Directory(p.join(documents.parent.path, 'tmp'))];
}

class SharedPreferencesLocalUserDataPurger implements LocalUserDataPurger {
  const SharedPreferencesLocalUserDataPurger({
    this.tempRoots = defaultDraftMediaRoots,
  });

  static const formDraftPrefix = 'pawmate.formDraft.';
  static const accountScopedKeyPrefixes = [
    'pawmate.adoption.',
    formDraftPrefix,
    'onboardingDraft',
  ];
  static const _chatDraftPrefix = 'pawmate.adoption.chat.';
  static const _onboardingPhotoKey = 'onboardingDraftPhotoPath';

  final Future<List<Directory>> Function() tempRoots;

  @override
  Future<void> purge() async {
    LocalUserDataEpoch.advance();
    final preferences = await SharedPreferences.getInstance();
    final ownedKeys = preferences
        .getKeys()
        .where((key) => accountScopedKeyPrefixes.any(key.startsWith))
        .toList(growable: false);
    final mediaPaths = _draftMediaPaths(preferences, ownedKeys);
    for (final key in ownedKeys) {
      await preferences.remove(key);
    }
    await _deleteTempFiles(mediaPaths);
    // Not awaited: emptying a large image cache must not delay logout.
    unawaited(_clearTempRoots());
  }

  // image_picker copies every pick (pet photos too, not only drafts) into
  // the temp folder, and network image caches hold the last account's photos.
  // Nothing there must outlive the session, so empty each root but keep it.
  Future<void> _clearTempRoots() async {
    final List<Directory> roots;
    try {
      roots = await tempRoots();
    } on Object {
      return;
    }
    for (final root in roots) {
      try {
        if (!root.existsSync()) continue;
        await for (final entry in root.list(followLinks: false)) {
          await _deleteQuietly(entry);
        }
      } on Object {
        // Unreadable root; the OS clears temp folders eventually.
      }
    }
  }

  Future<void> _deleteQuietly(FileSystemEntity entry) async {
    try {
      await entry.delete(recursive: true);
    } on Object {
      // Locked or already gone.
    }
  }

  List<String> _draftMediaPaths(SharedPreferences prefs, List<String> keys) {
    final paths = <String>[
      if (prefs.getString(_onboardingPhotoKey) case final String path) path,
    ];
    for (final key in keys.where((key) => key.startsWith(_chatDraftPrefix))) {
      paths.addAll(_chatMediaPaths(prefs.getString(key)));
    }
    return paths;
  }

  Iterable<String> _chatMediaPaths(String? raw) {
    try {
      final media = (jsonDecode(raw ?? '') as Map)['media'] as List? ?? [];
      return media
          .whereType<Map>()
          .map((item) => item['path'])
          .whereType<String>();
    } on Object {
      return const [];
    }
  }

  // Only files inside the app's own temp folders are deleted, so a draft path
  // can never remove a gallery photo or anything outside the sandbox.
  Future<void> _deleteTempFiles(List<String> paths) async {
    if (paths.isEmpty) return;
    final List<String> roots;
    try {
      roots = [
        for (final dir in await tempRoots()) p.normalize(dir.absolute.path),
      ];
    } on Object {
      return;
    }
    for (final path in paths) {
      final target = p.normalize(File(path).absolute.path);
      if (!roots.any((root) => p.isWithin(root, target))) continue;
      try {
        await File(target).delete();
      } on Object {
        // Already gone or locked; the OS clears temp folders eventually.
      }
    }
  }
}
