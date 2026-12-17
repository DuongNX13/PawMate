import 'package:flutter/material.dart';

import '../../app/theme/app_text_styles.dart';
import '../../app/theme/app_tokens.dart';

enum PawMateButtonVariant { primary, secondary, ghost, danger }

class PawMateButton extends StatelessWidget {
  const PawMateButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.variant = PawMateButtonVariant.primary,
    this.isLoading = false,
    this.leadingIcon,
    this.trailingIcon,
    this.fullWidth = true,
    this.semanticLabel,
    this.focusNode,
    this.autofocus = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final PawMateButtonVariant variant;
  final bool isLoading;
  final IconData? leadingIcon;
  final IconData? trailingIcon;
  final bool fullWidth;
  final String? semanticLabel;
  final FocusNode? focusNode;
  final bool autofocus;

  @override
  Widget build(BuildContext context) {
    final enabled = onPressed != null && !isLoading;
    final colors = _ButtonColors.resolve(context, variant, enabled: enabled);
    final content = Row(
      mainAxisSize: fullWidth ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (isLoading)
          SizedBox.square(
            dimension: 18,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              color: colors.foreground,
            ),
          )
        else if (leadingIcon != null)
          Icon(leadingIcon, size: 20, color: colors.foreground),
        if (isLoading || leadingIcon != null)
          const SizedBox(width: AppSpacing.s8),
        Flexible(
          child: Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: AppTextStyles.button(color: colors.foreground),
          ),
        ),
        if (!isLoading && trailingIcon != null) ...[
          const SizedBox(width: AppSpacing.s8),
          Icon(trailingIcon, size: 20, color: colors.foreground),
        ],
      ],
    );

    return Semantics(
      button: true,
      enabled: enabled,
      label: semanticLabel ?? label,
      value: isLoading ? 'Đang xử lý' : null,
      liveRegion: isLoading,
      child: ExcludeSemantics(
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(AppRadius.md),
          child: InkWell(
            onTap: enabled ? onPressed : null,
            focusNode: focusNode,
            autofocus: autofocus,
            canRequestFocus: enabled,
            borderRadius: BorderRadius.circular(AppRadius.md),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 160),
              width: fullWidth ? double.infinity : null,
              constraints: const BoxConstraints(
                minWidth: AppControlSize.minTouchTarget,
                minHeight: AppControlSize.buttonHeight,
              ),
              padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s16),
              decoration: BoxDecoration(
                color: colors.background,
                border: Border.all(color: colors.border),
                borderRadius: BorderRadius.circular(AppRadius.md),
                boxShadow: enabled && variant == PawMateButtonVariant.primary
                    ? AppShadows.soft
                    : null,
              ),
              alignment: Alignment.center,
              child: content,
            ),
          ),
        ),
      ),
    );
  }
}

class _ButtonColors {
  const _ButtonColors({
    required this.background,
    required this.foreground,
    required this.border,
  });

  final Color background;
  final Color foreground;
  final Color border;

  static _ButtonColors resolve(
    BuildContext context,
    PawMateButtonVariant variant, {
    required bool enabled,
  }) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    if (!enabled) {
      return _ButtonColors(
        background: isDark ? AppColors.darkBorder : AppColors.surfaceVariant,
        foreground: isDark ? AppColors.darkTextSecondary : AppColors.textMuted,
        border: isDark ? AppColors.darkBorder : AppColors.border,
      );
    }

    return switch (variant) {
      PawMateButtonVariant.primary => const _ButtonColors(
        background: AppColors.primary500,
        foreground: Colors.white,
        border: AppColors.primary500,
      ),
      PawMateButtonVariant.secondary => _ButtonColors(
        background: isDark ? AppColors.darkSurface : AppColors.surface,
        foreground: isDark ? Colors.white : AppColors.primary700,
        border: isDark ? AppColors.darkBorder : AppColors.borderStrong,
      ),
      PawMateButtonVariant.ghost => _ButtonColors(
        background: Colors.transparent,
        foreground: isDark ? Colors.white : AppColors.primary700,
        border: Colors.transparent,
      ),
      PawMateButtonVariant.danger => const _ButtonColors(
        background: AppColors.error,
        foreground: Colors.white,
        border: AppColors.error,
      ),
    };
  }
}
