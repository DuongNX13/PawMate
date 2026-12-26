import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'local_user_data_purger.dart';

final formDraftStoreProvider = Provider<FormDraftStore>(
  (ref) => const FormDraftStore(),
);

/// Keeps what was typed into a long form on the device, because Android may
/// stop the app while it is in the background. Signing out removes it all.
///
/// Every method is best effort: a form must keep working without its draft.
class FormDraftStore {
  const FormDraftStore();

  Future<Map<String, Object?>?> read(String form) async {
    try {
      final raw = (await SharedPreferences.getInstance()).getString(_key(form));
      return raw == null ? null : jsonDecode(raw) as Map<String, Object?>;
    } on Object {
      return null;
    }
  }

  /// A null [draft] removes the stored one.
  Future<void> save(String form, Map<String, Object?>? draft) async {
    final epoch = LocalUserDataEpoch.current;
    try {
      final preferences = await SharedPreferences.getInstance();
      if (epoch != LocalUserDataEpoch.current) return;
      if (draft == null) {
        await preferences.remove(_key(form));
      } else {
        await preferences.setString(_key(form), jsonEncode(draft));
      }
    } on Object {
      // The text is still on screen; only recovery after a stop is lost.
    }
  }

  static String _key(String form) =>
      '${SharedPreferencesLocalUserDataPurger.formDraftPrefix}$form';
}
