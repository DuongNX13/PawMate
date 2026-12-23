import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/router/app_navigation.dart';
import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_ui.dart';
import '../../auth/application/auth_session_coordinator.dart';
import '../../auth/data/auth_api.dart';
import '../../auth/data/email_code.dart';

/// Supabase sends at most one code a minute to the same email.
const _resendWaitSeconds = 60;

// Keep in step with the web page in account-deletion-page.ts.
const _erasedItems = [
  'Email, tên, số điện thoại và mật khẩu',
  'Thú cưng, sổ sức khỏe, lịch nhắc và thông báo',
  'Đánh giá phòng khám, tin tìm thú lạc và ảnh của bạn',
  'Bài nhận nuôi bạn đăng và đơn nhận nuôi đang chờ',
];
const _keptItems = [
  'Chỗ bạn từng nhắn tin hoặc bình luận chỉ còn dòng báo đã xóa, không còn '
      'tên và nội dung',
  'Báo cáo vi phạm bạn từng gửi, không còn tên và lời giải thích của bạn',
  'Bản sao lưu dữ liệu đã mã hóa, tự xóa sau khoảng 30 ngày',
];

class DeleteAccountScreen extends ConsumerStatefulWidget {
  const DeleteAccountScreen({super.key});

  @override
  ConsumerState<DeleteAccountScreen> createState() =>
      _DeleteAccountScreenState();
}

class _DeleteAccountScreenState extends ConsumerState<DeleteAccountScreen> {
  final _formKey = GlobalKey<FormState>();
  final _codeController = TextEditingController();
  String? _codeSentTo;
  bool _isSubmitting = false;
  String? _errorText;
  int _resendSecondsLeft = 0;
  Timer? _resendTicker;

  @override
  void dispose() {
    _resendTicker?.cancel();
    _codeController.dispose();
    super.dispose();
  }

  void _startResendWait() {
    _resendTicker?.cancel();
    _resendSecondsLeft = _resendWaitSeconds;
    _resendTicker = Timer.periodic(const Duration(seconds: 1), (timer) {
      setState(() => _resendSecondsLeft -= 1);
      if (_resendSecondsLeft == 0) timer.cancel();
    });
  }

  Future<void> _run(
    Future<void> Function() action, {
    required String Function(int? statusCode) describeError,
  }) async {
    if (_isSubmitting) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _isSubmitting = true;
      _errorText = null;
    });
    try {
      await action();
    } on AuthApiException catch (error) {
      if (mounted) {
        setState(() => _errorText = describeError(error.statusCode));
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _sendCode(String email) => _run(
    () async {
      await ref.read(authApiProvider).requestAccountDeletionCode(email: email);
      if (!mounted) return;
      setState(() {
        _codeSentTo = email;
        _startResendWait();
      });
    },
    describeError: (statusCode) => statusCode == 429
        ? 'Bạn đã thử quá nhiều lần. Hãy thử lại sau một giờ.'
        : 'Chưa gửi được mã. Hãy thử lại sau ít phút.',
  );

  Future<void> _deleteAccount(String email) async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final coordinator = ref.read(authSessionCoordinatorProvider);
    final router = GoRouter.of(context);
    await _run(
      () async {
        await ref
            .read(authApiProvider)
            .confirmAccountDeletion(email: email, token: _codeController.text);
        // Leave first: clearing the session on a protected route would make
        // the router open login with a link back to this screen.
        router.go('/auth/login?deleted=1');
        await coordinator.clearSession();
      },
      describeError: (statusCode) => switch (statusCode) {
        400 => 'Mã sai hoặc đã hết hạn. Kiểm tra lại, hoặc bấm Gửi lại mã.',
        429 => 'Bạn đã thử quá nhiều lần. Hãy thử lại sau một giờ.',
        _ => 'Chưa xóa được tài khoản. Hãy thử lại sau ít phút.',
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final email = ref.watch(authSessionSnapshotProvider).value?.user.email;
    final codeSentTo = _codeSentTo;
    return PawMatePageScaffold(
      key: const Key('delete-account-screen'),
      backgroundColor: AppColors.background,
      topBar: PawMateTopBar(
        title: 'Xóa tài khoản',
        titleColor: AppColors.deepGreen,
        titleSpacing: AppSpacing.s8,
        showBackButton: true,
        onBack: () => PawMateNavigation.backOrGo(context, '/profile/controls'),
      ),
      body: SingleChildScrollView(
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        padding: const EdgeInsets.fromLTRB(
          AppSpacing.s24,
          AppSpacing.s16,
          AppSpacing.s24,
          AppSpacing.s32,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Tài khoản bị xóa ngay sau khi bạn nhập đúng mã. '
              'Việc này không thể hoàn tác.',
              style: AppTextStyles.field(color: AppColors.textSecondary),
            ),
            const SizedBox(height: AppSpacing.s24),
            const _ItemList(title: 'Sẽ bị xóa', items: _erasedItems),
            const SizedBox(height: AppSpacing.s16),
            const _ItemList(title: 'Còn lại', items: _keptItems),
            const SizedBox(height: AppSpacing.s24),
            if (codeSentTo == null) ...[
              ..._errorBlock(),
              PawMateButton(
                key: const Key('delete-account-send-button'),
                label: 'Gửi mã xác nhận',
                isLoading: _isSubmitting,
                onPressed: _isSubmitting || email == null
                    ? null
                    : () => _sendCode(email),
              ),
            ] else
              _buildCodeStep(codeSentTo),
          ],
        ),
      ),
    );
  }

  List<Widget> _errorBlock() => [
    if (_errorText case final message?) ...[
      _ErrorText(message: message),
      const SizedBox(height: AppSpacing.s16),
    ],
  ];

  Widget _buildCodeStep(String email) {
    final canResend = !_isSubmitting && _resendSecondsLeft == 0;
    return Form(
      key: _formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Đã gửi mã tới $email. Nhớ xem cả mục thư rác.',
            style: AppTextStyles.field(color: AppColors.textSecondary),
          ),
          const SizedBox(height: AppSpacing.s12),
          PawMateTextField(
            key: const Key('delete-account-code-field'),
            controller: _codeController,
            label: 'Mã trong email',
            hintText: '12345678',
            isRequired: true,
            showRequiredIndicator: false,
            enabled: !_isSubmitting,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.done,
            validator: (value) => (value ?? '').length == emailCodeLength
                ? null
                : 'Nhập đủ $emailCodeLength số trong email',
            inputFormatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(emailCodeLength),
            ],
          ),
          const SizedBox(height: AppSpacing.s16),
          ..._errorBlock(),
          PawMateButton(
            key: const Key('delete-account-confirm-button'),
            label: 'Xóa tài khoản vĩnh viễn',
            variant: PawMateButtonVariant.danger,
            isLoading: _isSubmitting,
            onPressed: _isSubmitting ? null : () => _deleteAccount(email),
          ),
          TextButton(
            key: const Key('delete-account-resend'),
            style: TextButton.styleFrom(
              minimumSize: const Size(
                AppControlSize.minTouchTarget,
                AppControlSize.minTouchTarget,
              ),
            ),
            onPressed: canResend ? () => _sendCode(email) : null,
            child: Text(
              _resendSecondsLeft > 0
                  ? 'Gửi lại mã sau $_resendSecondsLeft giây'
                  : 'Gửi lại mã',
              textAlign: TextAlign.center,
            ),
          ),
        ],
      ),
    );
  }
}

class _ItemList extends StatelessWidget {
  const _ItemList({required this.title, required this.items});

  final String title;
  final List<String> items;

  @override
  Widget build(BuildContext context) {
    final style = AppTextStyles.body(color: AppColors.textPrimary);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(
          header: true,
          child: Text(
            title,
            style: style.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        for (final item in items)
          Padding(
            padding: const EdgeInsets.only(top: AppSpacing.s8),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ExcludeSemantics(child: Text('•  ', style: style)),
                Expanded(child: Text(item, style: style)),
              ],
            ),
          ),
      ],
    );
  }
}

class _ErrorText extends StatelessWidget {
  const _ErrorText({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Text(
        message,
        key: const Key('delete-account-error'),
        style: AppTextStyles.body(
          color: AppColors.error,
        ).copyWith(fontWeight: FontWeight.w500),
      ),
    );
  }
}
