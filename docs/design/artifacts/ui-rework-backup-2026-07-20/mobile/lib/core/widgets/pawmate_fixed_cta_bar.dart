import 'package:flutter/material.dart';

import '../../app/theme/app_tokens.dart';
import 'pawmate_button.dart';

class PawMateAction {
  const PawMateAction({
    required this.label,
    required this.onPressed,
    this.variant = PawMateButtonVariant.primary,
    this.isLoading = false,
    this.icon,
    this.trailingIcon,
    this.semanticLabel,
  });

  final String label;
  final VoidCallback? onPressed;
  final PawMateButtonVariant variant;
  final bool isLoading;
  final IconData? icon;
  final IconData? trailingIcon;
  final String? semanticLabel;
}

class PawMateFixedCtaBar extends StatelessWidget {
  const PawMateFixedCtaBar({
    super.key,
    required this.primaryAction,
    this.secondaryAction,
    this.padding = const EdgeInsets.fromLTRB(
      AppSpacing.s16,
      AppSpacing.s12,
      AppSpacing.s16,
      AppSpacing.s12,
    ),
  });

  final PawMateAction primaryAction;
  final PawMateAction? secondaryAction;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final textScale = MediaQuery.textScalerOf(context).scale(1);
    final stackActions =
        secondaryAction != null && (width < 320 || textScale > 1.3);
    final resolvedPadding = padding.resolve(Directionality.of(context));
    final actionHeight = stackActions
        ? (AppControlSize.buttonHeight * 2) + AppSpacing.s8
        : AppControlSize.buttonHeight;
    // Scaffold does not resize a bottomNavigationBar for the IME. Reserve the
    // keyboard inset here so a fixed form CTA remains reachable while typing.
    final safeBottom = MediaQuery.paddingOf(context).bottom;
    final imeBottom = MediaQuery.viewInsetsOf(context).bottom;
    final bottomInset = imeBottom > safeBottom ? imeBottom : safeBottom;
    final imeSpacer = bottomInset - safeBottom;
    final barHeight = actionHeight + resolvedPadding.vertical + bottomInset;
    final actions = stackActions
        ? Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _buildAction(primaryAction),
              const SizedBox(height: AppSpacing.s8),
              _buildAction(secondaryAction!),
            ],
          )
        : Row(
            mainAxisSize: MainAxisSize.max,
            children: [
              if (secondaryAction != null) ...[
                Expanded(child: _buildAction(secondaryAction!)),
                const SizedBox(width: AppSpacing.s12),
              ],
              Expanded(
                flex: secondaryAction == null ? 1 : 2,
                child: _buildAction(primaryAction),
              ),
            ],
          );

    return SizedBox(
      height: barHeight,
      child: Material(
        color: Theme.of(context).brightness == Brightness.dark
            ? AppColors.darkSurface
            : AppColors.surface,
        elevation: 8,
        shadowColor: AppColors.shadow,
        child: SafeArea(
          top: false,
          minimum: EdgeInsets.zero,
          child: Padding(
            padding: padding,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                SizedBox(height: actionHeight, child: actions),
                if (imeSpacer > 0) SizedBox(height: imeSpacer),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildAction(PawMateAction action) {
    return PawMateButton(
      label: action.label,
      onPressed: action.onPressed,
      variant: action.variant,
      isLoading: action.isLoading,
      leadingIcon: action.icon,
      trailingIcon: action.trailingIcon,
      semanticLabel: action.semanticLabel,
    );
  }
}
