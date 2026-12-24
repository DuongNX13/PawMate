import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Root of the app's providers.
///
/// Riverpod repeats a failed load ten times by default and shows "loading"
/// for over a minute meanwhile. Screens have their own "Thử lại" button, so a
/// failure is shown at once.
class AppScope extends StatelessWidget {
  const AppScope({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) =>
      ProviderScope(retry: _noAutomaticRetry, child: child);
}

Duration? _noAutomaticRetry(int retryCount, Object error) => null;
