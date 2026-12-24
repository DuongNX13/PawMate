import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/storage/local_user_data_purger.dart';
import '../data/auth_api.dart';
import '../data/auth_session_store.dart';

final authSessionRevisionProvider = NotifierProvider<_AuthSessionRevision, int>(
  _AuthSessionRevision.new,
);

class _AuthSessionRevision extends Notifier<int> {
  @override
  int build() => 0;

  void bump() => state += 1;
}

/// True while a stored session cannot be confirmed because the server cannot
/// be reached.
final sessionConnectionLostProvider =
    NotifierProvider<_SessionConnectionLost, bool>(_SessionConnectionLost.new);

class _SessionConnectionLost extends Notifier<bool> {
  @override
  bool build() => false;

  void set(bool lost) => state = lost;
}

final Provider<AuthSessionCoordinator> authSessionCoordinatorProvider =
    Provider<AuthSessionCoordinator>((ref) {
      return AuthSessionCoordinator(
        ref.watch(authSessionStoreProvider),
        ref.watch(authApiProvider),
        markerStore: ref.watch(authSessionMarkerStoreProvider),
        onSessionChanged: () =>
            ref.read(authSessionRevisionProvider.notifier).bump(),
        onConnectionLost: (lost) {
          if (!ref.mounted) return;
          ref.read(sessionConnectionLostProvider.notifier).set(lost);
        },
      );
    });

final authSessionMarkerStoreProvider = Provider<AuthSessionMarkerStore>((ref) {
  return SharedPreferencesAuthSessionMarkerStore();
});

final FutureProvider<AuthSession?> authSessionSnapshotProvider =
    FutureProvider.autoDispose<AuthSession?>((ref) async {
      ref.watch(authSessionRevisionProvider);
      final AuthSession? session;
      try {
        session = await ref
            .watch(authSessionCoordinatorProvider)
            .readValidSession();
      } on AuthSessionUnavailableException catch (error) {
        // The person is still signed in. Requests stay blocked by the
        // authenticated client until the server confirms the session.
        if (ref.mounted) _reloadWhenReconnected(ref);
        return error.session;
      } on Object {
        // Auth state is a security boundary. Storage and validation failures
        // must resolve to signed-out UI instead of surfacing an unhandled
        // provider error or opening a protected route.
        return null;
      }
      final expiresAt = DateTime.tryParse(
        session?.accessTokenExpiresAt ?? '',
      )?.toUtc();
      if (expiresAt != null) {
        final refreshAt = expiresAt.subtract(
          AuthSessionCoordinator.accessTokenRefreshSkew,
        );
        final delay = refreshAt.difference(DateTime.now().toUtc());
        if (delay > Duration.zero) {
          final timer = Timer(delay, ref.invalidateSelf);
          ref.onDispose(timer.cancel);
        }
      }
      return session;
    });

/// Checks again in the background, so that screens keep the stored session
/// instead of waiting for each attempt.
void _reloadWhenReconnected(Ref ref) {
  ref.listen(sessionConnectionLostProvider, (_, lost) {
    if (!lost) ref.invalidateSelf();
  });

  Timer? timer;
  ref.onDispose(() => timer?.cancel());
  void scheduleCheck() {
    timer = Timer(offlineSessionRetryInterval, () async {
      try {
        await ref.read(authSessionCoordinatorProvider).readValidSession();
        if (ref.mounted) ref.invalidateSelf();
      } on Object {
        if (ref.mounted) scheduleCheck();
      }
    });
  }

  scheduleCheck();
}

final FutureProvider<String?> authAccessTokenProvider =
    FutureProvider.autoDispose<String?>((ref) async {
      final session = await ref.watch(authSessionSnapshotProvider.future);
      final token = session?.accessToken.trim();
      return token == null || token.isEmpty ? null : token;
    });

const offlineSessionRetryInterval = Duration(seconds: 10);

/// The server could not be asked whether [session] is still valid. This is not
/// a sign-out, and the access token may have expired.
class AuthSessionUnavailableException implements Exception {
  const AuthSessionUnavailableException(this.session);

  final AuthSession session;

  @override
  String toString() => 'Không thể kết nối tới máy chủ PawMate.';
}

abstract interface class AuthSessionLifecycle {
  Future<AuthSession?> readValidSession();

  Future<AuthSession?> forceRefreshSession();
}

abstract interface class AuthSessionMarkerStore {
  Future<bool> isSignedOut();

  /// Whether the device last recorded an active session.
  Future<bool> hadActiveSession();

  Future<void> write({required bool active, required bool signedOut});
}

class SharedPreferencesAuthSessionMarkerStore
    implements AuthSessionMarkerStore {
  static const activeSessionKey = 'hasActiveSession';
  static const signedOutTombstoneKey = 'authSessionSignedOut';

  @override
  Future<bool> isSignedOut() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(signedOutTombstoneKey) == true;
  }

  @override
  Future<bool> hadActiveSession() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(activeSessionKey) == true;
  }

  @override
  Future<void> write({required bool active, required bool signedOut}) async {
    final prefs = await SharedPreferences.getInstance();
    // Persist the security boundary first. A later hint-write failure must not
    // leave a stale secure session usable after restart.
    final tombstoneSaved = await prefs.setBool(
      signedOutTombstoneKey,
      signedOut,
    );
    if (!tombstoneSaved) {
      throw StateError('Unable to persist the signed-out marker.');
    }
    final activeSaved = await prefs.setBool(activeSessionKey, active);
    if (!activeSaved) {
      throw StateError('Unable to persist the active-session hint.');
    }
  }
}

class AuthSessionPersistenceException implements Exception {
  const AuthSessionPersistenceException({
    required this.secureStorageError,
    required this.markerStoreError,
  });

  final Object secureStorageError;
  final Object markerStoreError;

  @override
  String toString() => 'Unable to persist a fail-closed authentication state.';
}

class AuthSessionCoordinator implements AuthSessionLifecycle {
  AuthSessionCoordinator(
    this._store,
    this._api, {
    AuthSessionMarkerStore? markerStore,
    LocalUserDataPurger? localDataPurger,
    DateTime Function()? now,
    void Function()? onSessionChanged,
    void Function(bool lost)? onConnectionLost,
  }) : _markerStore = markerStore ?? SharedPreferencesAuthSessionMarkerStore(),
       _localDataPurger =
           localDataPurger ?? const SharedPreferencesLocalUserDataPurger(),
       _now = now ?? DateTime.now,
       _onSessionChanged = onSessionChanged,
       _onConnectionLost = onConnectionLost;

  static const accessTokenRefreshSkew = Duration(seconds: 30);

  final AuthSessionStore _store;
  final AuthApi _api;
  final AuthSessionMarkerStore _markerStore;
  final LocalUserDataPurger _localDataPurger;
  final DateTime Function() _now;
  final void Function()? _onSessionChanged;
  final void Function(bool lost)? _onConnectionLost;
  Future<void> _operationQueue = Future<void>.value();
  bool _signedOutInMemory = false;
  bool _sessionValidatedInProcess = false;
  Future<AuthSession?>? _sharedRead;

  /// Throws [AuthSessionUnavailableException] when a stored session exists but
  /// the server cannot be reached.
  ///
  /// Callers that arrive during a read share its result. Without that, every
  /// waiting request would sit through its own connection timeout in turn.
  @override
  Future<AuthSession?> readValidSession() {
    final shared = _sharedRead;
    if (shared != null) return shared;

    final read = _enqueue(_readValidSessionUnlocked);
    _sharedRead = read;
    void release() {
      if (identical(_sharedRead, read)) _sharedRead = null;
    }

    read.then((_) => release(), onError: (_) => release());
    return read;
  }

  @override
  Future<AuthSession?> forceRefreshSession() {
    return _enqueue(() => _readValidSessionUnlocked(forceRefresh: true));
  }

  Future<void> saveSession(AuthSession session) {
    return _enqueue(() async {
      if (!_hasUsableRefreshCredentials(session)) {
        throw StateError('Cannot persist an invalid authentication session.');
      }

      await _store.save(session);
      try {
        await _markerStore.write(active: true, signedOut: false);
        _signedOutInMemory = false;
        _sessionValidatedInProcess = true;
      } on Object catch (error, stackTrace) {
        try {
          await _clearLocalSession(signedOut: true);
        } on Object {
          // The original marker failure remains the actionable save error.
        }
        _notifySessionChanged();
        Error.throwWithStackTrace(error, stackTrace);
      }
      _notifySessionChanged();
    });
  }

  /// Works on the stored session, whose tokens may be newer than any copy a
  /// screen still holds.
  Future<void> markTermsAccepted() {
    return _enqueue(() async {
      final session = await _store.read();
      if (session == null) return;
      await _store.save(
        AuthSession(
          user: session.user.withTermsAccepted(),
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          accessTokenExpiresAt: session.accessTokenExpiresAt,
          refreshTokenExpiresAt: session.refreshTokenExpiresAt,
        ),
      );
      _notifySessionChanged();
    });
  }

  Future<void> logout() {
    return _enqueue(() async {
      final session = await _readStoredSession();
      if (!_hasUsableRefreshCredentials(session)) {
        await _clearLocalSessionAndNotify(signedOut: true);
        return;
      }

      try {
        await _api.logout(refreshToken: session!.refreshToken);
      } on AuthApiException catch (error) {
        if (error.statusCode != 401) {
          rethrow;
        }
        // A rejected refresh credential is already unusable server-side.
      }

      await _clearLocalSessionAndNotify(signedOut: true);
    });
  }

  Future<void> clearSession() {
    return _enqueue(() => _clearLocalSessionAndNotify(signedOut: true));
  }

  Future<AuthSession?> _readValidSessionUnlocked({
    bool forceRefresh = false,
  }) async {
    if (await _hasSignedOutTombstone()) {
      await _clearLocalSession(signedOut: true);
      return null;
    }

    AuthSession? session;
    try {
      session = await _store.read();
    } on Object {
      await _clearLocalSession(signedOut: true, endsAccountSession: true);
      return null;
    }

    if (!_hasUsableRefreshCredentials(session)) {
      // No session but an active marker means the data was restored from a
      // backup without its this-device-only Keychain session.
      await _clearLocalSession(
        signedOut: true,
        endsAccountSession: session != null || await _hadActiveSession(),
      );
      return null;
    }

    final currentSession = session!;
    if (forceRefresh ||
        !_sessionValidatedInProcess ||
        !_hasUsableAccessToken(currentSession)) {
      final AuthSession refreshed;
      try {
        refreshed = await _api.refresh(
          refreshToken: currentSession.refreshToken,
        );
      } on AuthApiException catch (error) {
        if (error.statusCode == 401) {
          await _clearLocalSession(signedOut: true, endsAccountSession: true);
          return null;
        }

        await _trySetSessionMarkers(active: true, signedOut: false);
        if (_isServerUnavailable(error)) {
          _onConnectionLost?.call(true);
          throw AuthSessionUnavailableException(currentSession);
        }
        // Refused for another reason: keep the refresh credential for a later
        // attempt, but do not open protected screens with it.
        _onConnectionLost?.call(false);
        return null;
      }

      if (!_hasUsableRefreshCredentials(refreshed) ||
          !_hasUsableAccessToken(refreshed)) {
        await _clearLocalSession(signedOut: true, endsAccountSession: true);
        return null;
      }

      try {
        await _store.save(refreshed);
      } on Object {
        // The server rotated the token, so the stale local session must not be
        // reused when the new credential cannot be persisted.
        await _clearLocalSession(signedOut: true, endsAccountSession: true);
        return null;
      }
      session = refreshed;
      _sessionValidatedInProcess = true;
      _onConnectionLost?.call(false);
    } else {
      session = currentSession;
    }

    _signedOutInMemory = false;
    await _trySetSessionMarkers(active: true, signedOut: false);
    return session;
  }

  bool _isServerUnavailable(AuthApiException error) {
    final status = error.statusCode;
    return status == null || status == 408 || status == 429 || status >= 500;
  }

  Future<AuthSession?> _readStoredSession() async {
    try {
      return await _store.read();
    } on Object {
      return null;
    }
  }

  bool _hasUsableRefreshCredentials(AuthSession? session) {
    if (session == null ||
        session.user.id.trim().isEmpty ||
        session.accessToken.trim().isEmpty ||
        session.refreshToken.trim().isEmpty) {
      return false;
    }

    final refreshExpiresAt = DateTime.tryParse(
      session.refreshTokenExpiresAt,
    )?.toUtc();
    if (refreshExpiresAt == null) {
      return false;
    }

    return refreshExpiresAt.isAfter(_now().toUtc());
  }

  bool _hasUsableAccessToken(AuthSession session) {
    final accessExpiresAt = DateTime.tryParse(
      session.accessTokenExpiresAt,
    )?.toUtc();
    return accessExpiresAt != null &&
        accessExpiresAt.isAfter(_now().toUtc().add(accessTokenRefreshSkew));
  }

  /// [endsAccountSession] is true only when a stored session existed and is
  /// now over. A cold start with no session must keep pre-login drafts.
  Future<void> _clearLocalSession({
    required bool signedOut,
    bool endsAccountSession = false,
  }) async {
    _signedOutInMemory = signedOut;
    _sessionValidatedInProcess = false;
    _onConnectionLost?.call(false);
    Object? secureStorageError;
    try {
      await _store.clear();
    } on Object catch (error) {
      secureStorageError = error;
    }

    Object? markerStoreError;
    try {
      await _markerStore.write(active: false, signedOut: signedOut);
    } on Object catch (error) {
      markerStoreError = error;
    }

    if (endsAccountSession) {
      try {
        await _localDataPurger.purge();
      } on Object {
        // Purge is best effort: the signed-out marker above already blocks
        // the old session, and a failed purge must not block logout.
      }
    }

    if (secureStorageError != null && markerStoreError != null) {
      throw AuthSessionPersistenceException(
        secureStorageError: secureStorageError,
        markerStoreError: markerStoreError,
      );
    }
  }

  Future<void> _clearLocalSessionAndNotify({required bool signedOut}) async {
    try {
      await _clearLocalSession(signedOut: signedOut, endsAccountSession: true);
    } finally {
      _notifySessionChanged();
    }
  }

  void _notifySessionChanged() {
    _onSessionChanged?.call();
  }

  Future<bool> _hasSignedOutTombstone() async {
    if (_signedOutInMemory) {
      return true;
    }
    try {
      return await _markerStore.isSignedOut();
    } on Object {
      // If marker state cannot be read, do not trust a cached secure session.
      return true;
    }
  }

  Future<bool> _hadActiveSession() async {
    try {
      return await _markerStore.hadActiveSession();
    } on Object {
      return false;
    }
  }

  Future<void> _trySetSessionMarkers({
    required bool active,
    required bool signedOut,
  }) async {
    try {
      await _markerStore.write(active: active, signedOut: signedOut);
    } on Object {
      // Secure storage remains authoritative for a valid session. Marker
      // writes are best-effort outside save/clear security transitions.
    }
  }

  Future<T> _enqueue<T>(Future<T> Function() operation) {
    // A read requested after this operation must see its effect.
    _sharedRead = null;
    final completer = Completer<T>();
    _operationQueue = _operationQueue.then((_) async {
      try {
        completer.complete(await operation());
      } on Object catch (error, stackTrace) {
        completer.completeError(error, stackTrace);
      }
    });
    return completer.future;
  }
}
