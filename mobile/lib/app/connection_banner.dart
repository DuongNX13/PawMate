import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../features/auth/application/auth_session_coordinator.dart';
import 'theme/app_text_styles.dart';
import 'theme/app_tokens.dart';

/// Shows a strip above [child] while the server cannot confirm the session.
class ConnectionBanner extends ConsumerWidget {
  const ConnectionBanner({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lost = ref.watch(sessionConnectionLostProvider);
    return Column(
      children: [
        if (lost) const _Strip(),
        // Stays at the same place in the tree so screens keep their state.
        Expanded(
          key: const ValueKey('connection-banner-content'),
          child: MediaQuery.removePadding(
            context: context,
            removeTop: lost,
            child: child,
          ),
        ),
      ],
    );
  }
}

class _Strip extends StatelessWidget {
  const _Strip();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Material(
        key: const Key('connection-lost-banner'),
        color: AppColors.warningSoft,
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.s16,
              vertical: AppSpacing.s8,
            ),
            child: SizedBox(
              width: double.infinity,
              child: Text(
                'Chưa kết nối được máy chủ. PawMate đang tự thử lại.',
                textAlign: TextAlign.center,
                style: AppTextStyles.captionStrong(color: AppColors.warning),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
