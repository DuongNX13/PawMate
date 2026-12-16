import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_adaptive.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../../../core/widgets/pawmate_text_field.dart';
import '../data/auth_api.dart';

/// Must match the Email OTP length set in the Supabase dashboard.
const passwordResetCodeLength = 8;
const _maxEmailLength = 254;
const _minPasswordLength = 8;
const _maxPasswordLength = 64;

const _codeSentMessage =
    'Nếu email này có tài khoản PawMate, mã đặt lại đã được gửi.';

String _messageForResetError(AuthApiException error) => switch (error.code) {
  'AUTH_015' => 'Mã không đúng. Kiểm tra lại email mới nhất.',
  'AUTH_017' => 'Mã sai hoặc đã hết hạn. Kiểm tra lại, hoặc bấm Gửi lại mã.',
  'AUTH_002' => 'Mật khẩu cần 8–64 ký tự, có cả chữ và số.',
  _ => error.message,
};

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key, this.initialEmail});

  final String? initialEmail;

  @override
  ConsumerState<ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _emailFormKey = GlobalKey<FormState>();
  final _resetFormKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _codeController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  bool _codeSent = false;
  bool _isSubmitting = false;
  String? _errorText;
  DateTime? _resendAvailableAt;
  Timer? _resendTicker;

  @override
  void initState() {
    super.initState();
    _emailController.text = widget.initialEmail?.trim() ?? '';
  }

  @override
  void dispose() {
    _resendTicker?.cancel();
    _emailController.dispose();
    _codeController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  int get _resendSecondsLeft {
    final availableAt = _resendAvailableAt;
    if (availableAt == null) return 0;
    final seconds = availableAt.difference(DateTime.now()).inSeconds;
    return seconds > 0 ? seconds : 0;
  }

  void _startResendTicker() {
    _resendTicker?.cancel();
    _resendTicker = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted || _resendSecondsLeft == 0) timer.cancel();
      if (mounted) setState(() {});
    });
  }

  String? _validateEmail(String? value) {
    final email = (value ?? '').trim();
    if (email.isEmpty) return 'Vui lòng nhập email';
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      return 'Email chưa đúng định dạng';
    }
    return null;
  }

  String? _validateCode(String? value) {
    return (value ?? '').length == passwordResetCodeLength
        ? null
        : 'Nhập đủ $passwordResetCodeLength số trong email';
  }

  String? _validatePassword(String? value) {
    final password = value ?? '';
    if (password.length < _minPasswordLength) {
      return 'Mật khẩu tối thiểu 8 ký tự';
    }
    if (password.length > _maxPasswordLength) {
      return 'Mật khẩu tối đa 64 ký tự';
    }
    if (!RegExp('[A-Za-z]').hasMatch(password) ||
        !RegExp('[0-9]').hasMatch(password)) {
      return 'Mật khẩu cần có chữ và số';
    }
    return null;
  }

  String? _validateConfirm(String? value) {
    return value == _passwordController.text
        ? null
        : 'Mật khẩu xác nhận không khớp';
  }

  Future<void> _run(Future<void> Function() action) async {
    FocusScope.of(context).unfocus();
    setState(() {
      _isSubmitting = true;
      _errorText = null;
    });
    try {
      await action();
    } on AuthApiException catch (error) {
      if (mounted) setState(() => _errorText = _messageForResetError(error));
    } catch (_) {
      if (mounted) {
        setState(() => _errorText = 'Chưa gửi được. Vui lòng thử lại.');
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _sendCode() async {
    if (_isSubmitting) return;
    if (!_codeSent && !(_emailFormKey.currentState?.validate() ?? false)) {
      return;
    }
    await _run(() async {
      final response = await ref
          .read(authApiProvider)
          .requestPasswordReset(email: _emailController.text.trim());
      if (!mounted) return;
      setState(() {
        _codeSent = true;
        _resendAvailableAt = response.resendAvailableAt;
      });
      _startResendTicker();
    });
  }

  Future<void> _resetPassword() async {
    if (_isSubmitting || !(_resetFormKey.currentState?.validate() ?? false)) {
      return;
    }
    final email = _emailController.text.trim();
    await _run(() async {
      await ref
          .read(authApiProvider)
          .resetPassword(
            email: email,
            token: _codeController.text,
            password: _passwordController.text,
          );
      if (!mounted) return;
      context.go(
        Uri(
          path: '/auth/login',
          queryParameters: {'email': email, 'reset': '1'},
        ).toString(),
      );
    });
  }

  void _goBack() {
    if (context.canPop()) {
      context.pop();
      return;
    }
    context.go('/auth/login');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Align(
                alignment: Alignment.centerLeft,
                child: PawMateAdaptiveBackButton(
                  enabled: !_isSubmitting,
                  onPressed: _goBack,
                ),
              ),
              const SizedBox(height: AppSpacing.s12),
              Text(
                'Đặt lại mật khẩu',
                style: AppTextStyles.h1().copyWith(fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: AppSpacing.s8),
              Text(
                _codeSent
                    ? _codeSentMessage
                    : 'Nhập email bạn dùng để đăng nhập. PawMate sẽ gửi mã '
                          '$passwordResetCodeLength số vào email đó.',
                style: AppTextStyles.field(color: AppColors.textSecondary),
              ),
              if (_errorText != null) ...[
                const SizedBox(height: AppSpacing.s16),
                _ResetErrorText(message: _errorText!),
              ],
              const SizedBox(height: AppSpacing.s24),
              _buildEmailStep(),
              if (_codeSent) ...[
                const SizedBox(height: AppSpacing.s24),
                _buildResetStep(),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEmailStep() {
    return Form(
      key: _emailFormKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          PawMateTextField(
            key: const Key('forgot-password-email-field'),
            controller: _emailController,
            label: 'Email',
            hintText: 'example@gmail.com',
            isRequired: true,
            showRequiredIndicator: false,
            enabled: !_isSubmitting && !_codeSent,
            keyboardType: TextInputType.emailAddress,
            textInputAction: TextInputAction.done,
            validator: _validateEmail,
            inputFormatters: [
              LengthLimitingTextInputFormatter(_maxEmailLength),
            ],
          ),
          if (!_codeSent) ...[
            const SizedBox(height: AppSpacing.s16),
            PawMateButton(
              key: const Key('forgot-password-send-button'),
              label: 'Gửi mã',
              isLoading: _isSubmitting,
              onPressed: _isSubmitting ? null : _sendCode,
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildResetStep() {
    final secondsLeft = _resendSecondsLeft;
    return Form(
      key: _resetFormKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          PawMateTextField(
            key: const Key('forgot-password-code-field'),
            controller: _codeController,
            label: 'Mã trong email',
            hintText: '12345678',
            isRequired: true,
            showRequiredIndicator: false,
            enabled: !_isSubmitting,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.next,
            validator: _validateCode,
            inputFormatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(passwordResetCodeLength),
            ],
          ),
          const SizedBox(height: AppSpacing.s12),
          PawMateTextField(
            key: const Key('forgot-password-new-password-field'),
            controller: _passwordController,
            label: 'Mật khẩu mới',
            isRequired: true,
            showRequiredIndicator: false,
            enabled: !_isSubmitting,
            obscureText: true,
            textInputAction: TextInputAction.next,
            validator: _validatePassword,
          ),
          const SizedBox(height: AppSpacing.s12),
          PawMateTextField(
            key: const Key('forgot-password-confirm-password-field'),
            controller: _confirmController,
            label: 'Nhập lại mật khẩu mới',
            isRequired: true,
            showRequiredIndicator: false,
            enabled: !_isSubmitting,
            obscureText: true,
            textInputAction: TextInputAction.done,
            onSubmitted: (_) => _resetPassword(),
            validator: _validateConfirm,
          ),
          const SizedBox(height: AppSpacing.s16),
          PawMateButton(
            key: const Key('forgot-password-submit-button'),
            label: 'Đặt lại mật khẩu',
            isLoading: _isSubmitting,
            onPressed: _isSubmitting ? null : _resetPassword,
          ),
          TextButton(
            key: const Key('forgot-password-resend'),
            style: TextButton.styleFrom(
              minimumSize: const Size(
                AppControlSize.minTouchTarget,
                AppControlSize.minTouchTarget,
              ),
            ),
            onPressed: _isSubmitting || secondsLeft > 0 ? null : _sendCode,
            child: Text(
              secondsLeft > 0
                  ? 'Gửi lại mã sau $secondsLeft giây'
                  : 'Gửi lại mã',
              textAlign: TextAlign.center,
            ),
          ),
        ],
      ),
    );
  }
}

class _ResetErrorText extends StatelessWidget {
  const _ResetErrorText({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Text(
        message,
        key: const Key('forgot-password-error'),
        style: AppTextStyles.body(
          color: AppColors.error,
        ).copyWith(fontWeight: FontWeight.w500),
      ),
    );
  }
}
