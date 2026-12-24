import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'app_route_registry.dart';
import 'app_router.dart';

final appBackButtonDispatcherProvider = Provider<AppBackButtonDispatcher>((
  ref,
) {
  final dispatcher = AppBackButtonDispatcher(ref.watch(appRouterProvider));
  ref.onDispose(dispatcher.dispose);
  return dispatcher;
});

/// Most screens open with `go`, which leaves nothing to pop, so Android's Back
/// would close the app. This remembers the screens visited since the last tab
/// and returns to the previous one instead. A tab itself still exits.
class AppBackButtonDispatcher extends RootBackButtonDispatcher {
  AppBackButtonDispatcher(this._router) {
    _router.routerDelegate.addListener(_remember);
  }

  /// One-time screens (code entry, email check) are left out on purpose.
  static const _guestScreens = {'/onboarding', '/auth/login', '/auth/register'};

  final GoRouter _router;
  final List<Uri> _visited = [];

  Uri get _current => _router.routerDelegate.currentConfiguration.uri;

  void dispose() => _router.routerDelegate.removeListener(_remember);

  @override
  Future<bool> didPopRoute() async {
    final opened = _current;
    final trail = List.of(_visited);
    final previous = _previousLocation();
    final popped = await super.didPopRoute();
    // Dialogs and pushed pages leave the location as it was. A nested page
    // instead falls back to its parent, which may not be where it was opened.
    if (popped && _current == opened) return true;
    if (previous == null) return popped;
    _visited
      ..clear()
      ..addAll(trail);
    _router.go(previous);
    return true;
  }

  /// From Android 16 the system closes the app by itself unless Flutter asks
  /// to receive every Back press first.
  static bool receiveEveryBack(NavigationNotification notification) {
    SystemNavigator.setFrameworkHandlesBack(true);
    return true;
  }

  void _remember() {
    final uri = _current;
    final path = uri.path;
    final isGuestScreen = _guestScreens.contains(path);
    final isAppScreen =
        AppRouteRegistry.shellBranchIndexForLocation(path) != null;
    if (!isGuestScreen && !isAppScreen) return;

    final changedAccount =
        _visited.isNotEmpty &&
        _guestScreens.contains(_visited.last.path) != isGuestScreen;
    if (changedAccount || AppRouteRegistry.shellRoots.contains(path)) {
      _visited.clear();
    }
    final known = _visited.indexWhere((visited) => visited.path == path);
    if (known >= 0) _visited.removeRange(known, _visited.length);
    _visited.add(uri);
  }

  String? _previousLocation() {
    final path = _current.path;
    if (AppRouteRegistry.shellRoots.contains(path)) return null;
    for (final visited in _visited.reversed) {
      if (visited.path != path) return visited.toString();
    }
    final isAccountScreen = AppRouteRegistry.isSupportedAuthenticatedUri(
      _current,
    );
    return isAccountScreen ? AppRouteRegistry.shellRoots.first : null;
  }
}
