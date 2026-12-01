import 'package:flutter/material.dart';

import '../../app/theme/app_tokens.dart';

enum PawMateCardVariant { object, task, raised }

class PawMateCard extends StatelessWidget {
  const PawMateCard({
    super.key,
    required this.child,
    this.variant = PawMateCardVariant.object,
    this.onTap,
    this.semanticLabel,
    this.padding = const EdgeInsets.all(AppSpacing.s16),
    this.margin = EdgeInsets.zero,
    this.backgroundColor,
  });

  final Widget child;
  final PawMateCardVariant variant;
  final VoidCallback? onTap;
  final String? semanticLabel;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry margin;
  final Color? backgroundColor;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final fill =
        backgroundColor ??
        switch (variant) {
          PawMateCardVariant.object =>
            isDark ? AppColors.darkSurface : AppColors.surface,
          PawMateCardVariant.task =>
            isDark ? AppColors.darkSurface : AppColors.surfaceMuted,
          PawMateCardVariant.raised =>
            isDark ? AppColors.darkSurface : AppColors.surface,
        };
    final border = isDark ? AppColors.darkBorder : AppColors.border;
    final decoration = BoxDecoration(
      color: fill,
      border: Border.all(color: border),
      borderRadius: BorderRadius.circular(AppRadius.md),
      boxShadow: variant == PawMateCardVariant.raised
          ? AppShadows.raised
          : null,
    );

    Widget content = Padding(padding: padding, child: child);
    if (onTap != null) {
      content = Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppRadius.md),
          child: content,
        ),
      );
    }

    return Semantics(
      container: true,
      button: onTap != null,
      label: semanticLabel,
      child: Container(
        margin: margin,
        clipBehavior: Clip.antiAlias,
        decoration: decoration,
        child: content,
      ),
    );
  }
}
