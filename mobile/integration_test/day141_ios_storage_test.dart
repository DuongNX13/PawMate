import 'dart:convert';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:pawmate_mobile/features/auth/application/auth_session_coordinator.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/auth/data/auth_session_store.dart';

const _email = String.fromEnvironment('D141_TEST_EMAIL');
const _password = String.fromEnvironment('D141_TEST_PASSWORD');
const _reportMarker = 'D141_REPORT';
const _purgeTimeout = Duration(seconds: 10);
const _purgePollInterval = Duration(milliseconds: 250);
const _hostSnapshotWindow = Duration(seconds: 5);

/// Day 141 storage oracle on a real platform sandbox: the session lives only
/// in the Keychain, and logout leaves no account data in the app container.
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('session stays out of the sandbox and logout empties temp', (
    tester,
  ) async {
    expect(
      _email.isNotEmpty && _password.isNotEmpty,
      isTrue,
      reason: 'Pass D141_TEST_EMAIL and D141_TEST_PASSWORD via --dart-define.',
    );
    final container = ProviderContainer();
    addTearDown(container.dispose);
    final coordinator = container.read(authSessionCoordinatorProvider);
    final store = container.read(authSessionStoreProvider);
    final sandbox = (await getApplicationDocumentsDirectory()).parent;

    final session = await tester.runAsync(
      () => container.read(authApiProvider).login(
        email: _email,
        password: _password,
      ),
    );
    await tester.runAsync(() => coordinator.saveSession(session!));
    final secrets = [session!.accessToken, session.refreshToken];

    final stored = await tester.runAsync(store.read);
    expect(stored?.refreshToken, session.refreshToken);
    final leaksWhileSignedIn = await tester.runAsync(
      () => _filesContaining(sandbox, secrets),
    );
    expect(leaksWhileSignedIn, isEmpty);

    final planted = await tester.runAsync(_plantPickerCopies);
    expect(planted!.every((file) => file.existsSync()), isTrue);

    await tester.runAsync(coordinator.logout);

    expect(await tester.runAsync(store.read), isNull);
    final leftovers = await tester.runAsync(_waitForEmptyTempRoots);
    expect(leftovers, isEmpty);
    final leaksAfterLogout = await tester.runAsync(
      () => _filesContaining(sandbox, secrets),
    );
    expect(leaksAfterLogout, isEmpty);

    // The CI host reads the sandbox while this marker is present; Flutter
    // uninstalls the app as soon as the test returns.
    await tester.runAsync(() async {
      final marker = File(p.join(sandbox.path, 'Documents', 'd141-phase.txt'));
      await marker.writeAsString('after-logout');
      await Future<void>.delayed(_hostSnapshotWindow);
    });

    // The CI step copies this line into the evidence folder. No secrets here.
    // ignore: avoid_print
    print(
      '$_reportMarker ${jsonEncode({
        'platform': Platform.operatingSystem,
        'osVersion': Platform.operatingSystemVersion,
        'keychainRoundTrip': true,
        'plantedFiles': planted.length,
        'tempLeftoversAfterLogout': leftovers!.length,
        'sandboxFilesWithTokenSignedIn': leaksWhileSignedIn!.length,
        'sandboxFilesWithTokenAfterLogout': leaksAfterLogout!.length,
      })}',
    );
  });
}

/// Mirrors what image_picker leaves behind: a copy under a random folder in
/// both temp roots. The native picker cannot be driven from a test.
Future<List<File>> _plantPickerCopies() async {
  final roots = await _tempRoots();
  final files = <File>[];
  for (final root in roots) {
    final file = File(p.join(root.path, 'd141-probe', 'image_picker_1.jpg'));
    await file.create(recursive: true);
    await file.writeAsBytes(const [0xFF, 0xD8, 0xFF, 0xD9]);
    files.add(file);
  }
  return files;
}

Future<List<Directory>> _tempRoots() async {
  final cache = await getTemporaryDirectory();
  final documents = await getApplicationDocumentsDirectory();
  final tmp = Directory(p.join(documents.parent.path, 'tmp'));
  return {cache.path, tmp.path}.map(Directory.new).toList();
}

/// Logout empties the temp roots in the background, so poll for it.
Future<List<String>> _waitForEmptyTempRoots() async {
  final deadline = DateTime.now().add(_purgeTimeout);
  var leftovers = await _tempEntries();
  while (leftovers.isNotEmpty && DateTime.now().isBefore(deadline)) {
    await Future<void>.delayed(_purgePollInterval);
    leftovers = await _tempEntries();
  }
  return leftovers;
}

Future<List<String>> _tempEntries() async {
  final entries = <String>[];
  for (final root in await _tempRoots()) {
    if (!root.existsSync()) continue;
    await for (final entry in root.list(recursive: true, followLinks: false)) {
      if (entry is File) entries.add(entry.path);
    }
  }
  return entries;
}

Future<List<String>> _filesContaining(
  Directory root,
  List<String> secrets,
) async {
  final needles = secrets.map(utf8.encode).toList();
  final hits = <String>[];
  await for (final entry in root.list(recursive: true, followLinks: false)) {
    if (entry is! File) continue;
    final List<int> bytes;
    try {
      bytes = await entry.readAsBytes();
    } on FileSystemException {
      continue;
    }
    if (needles.any((needle) => _contains(bytes, needle))) {
      hits.add(p.relative(entry.path, from: root.path));
    }
  }
  return hits;
}

bool _contains(List<int> haystack, List<int> needle) {
  if (needle.isEmpty || needle.length > haystack.length) return false;
  for (var start = 0; start <= haystack.length - needle.length; start++) {
    var matched = true;
    for (var offset = 0; offset < needle.length; offset++) {
      if (haystack[start + offset] != needle[offset]) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}
