import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../application/auth_session_coordinator.dart';
import '../data/auth_api.dart';
import 'legal_links.dart';

/// Shown to signed-in people who have not accepted the current terms.
class TermsConsentScreen extends ConsumerStatefulWidget {
  const TermsConsentScreen({required this.returnTo, super.key});

  final String returnTo;

  @override
  ConsumerState<TermsConsentScreen> createState() => _TermsConsentScreenState();
}

class _TermsConsentScreenState extends ConsumerState<TermsConsentScreen> {
  bool _accepted = false;
  bool _isSubmitting = false;
  String? _errorText;

  Future<void> _run(
    Future<void> Function() action, {
    required String errorText,
  }) async {
    if (_isSubmitting) return;
    setState(() {
      _isSubmitting = true;
      _errorText = null;
    });
    try {
      await action();
    } on Object {
      if (mounted) setState(() => _errorText = errorText);
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _accept(AuthSession session, String version) => _run(() async {
    final coordinator = ref.read(authSessionCoordinatorProvider);
    final router = GoRouter.of(context);
    await ref
        .read(authApiProvider)
        .acceptTerms(accessToken: session.accessToken, version: version);
    await coordinator.markTermsAccepted();
    router.go(widget.returnTo);
  }, errorText: 'Chưa lưu được lựa chọn của bạn. Hãy thử lại sau ít phút.');

  Future<void> _logout() => _run(() async {
    final router = GoRouter.of(context);
    await ref.read(authSessionCoordinatorProvider).logout();
    router.go('/auth/login');
  }, errorText: 'Chưa thể đăng xuất an toàn. Vui lòng thử lại.');

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(authSessionSnapshotProvider).value;
    final version = session?.user.pendingTermsVersion;
    final canAccept = _accepted && !_isSubmitting && version != null;
    return Scaffold(
      key: const Key('terms-consent-screen'),
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(AppSpacing.s24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Điều khoản và chính sách',
                style: AppTextStyles.h1().copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: AppSpacing.s8),
              Text(
                'PawMate cần bạn đọc và đồng ý trước khi dùng tiếp.',
                style: AppTextStyles.field(color: AppColors.textSecondary),
              ),
              const SizedBox(height: AppSpacing.s24),
              TermsConsentField(
                value: _accepted,
                onChanged: _isSubmitting
                    ? null
                    : (value) => setState(() => _accepted = value),
              ),
              const SizedBox(height: AppSpacing.s16),
              if (_errorText case final message?) ...[
                Semantics(
                  liveRegion: true,
                  child: Text(
                    message,
                    style: AppTextStyles.body(color: AppColors.error),
                  ),
                ),
                const SizedBox(height: AppSpacing.s16),
              ],
              PawMateButton(
                key: const Key('terms-consent-accept'),
                label: 'Đồng ý và tiếp tục',
                isLoading: _isSubmitting,
                onPressed: canAccept ? () => _accept(session!, version) : null,
              ),
              const SizedBox(height: AppSpacing.s8),
              TextButton(
                key: const Key('terms-consent-logout'),
                style: _touchTarget,
                onPressed: _isSubmitting ? null : _logout,
                child: const Text('Đăng xuất'),
              ),
              TextButton(
                key: const Key('terms-consent-delete-account'),
                style: _touchTarget,
                onPressed: _isSubmitting
                    ? null
                    : () => context.push('/profile/delete-account'),
                child: const Text('Xóa tài khoản'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

final _touchTarget = TextButton.styleFrom(
  minimumSize: const Size(
    AppControlSize.minTouchTarget,
    AppControlSize.minTouchTarget,
  ),
);
