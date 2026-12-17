import 'package:flutter/material.dart';

import 'app_text_styles.dart';
import 'app_tokens.dart';

class AppTheme {
  static ThemeData light() => _build(Brightness.light);

  static ThemeData dark() => _build(Brightness.dark);

  static ThemeData _build(Brightness brightness) {
    final isLight = brightness == Brightness.light;
    final surface = isLight ? AppColors.surface : AppColors.darkSurface;
    final background = isLight
        ? AppColors.background
        : AppColors.darkBackground;
    final border = isLight ? AppColors.border : AppColors.darkBorder;
    final bodyColor = isLight ? AppColors.textPrimary : Colors.white;
    final secondaryColor = isLight
        ? AppColors.textSecondary
        : AppColors.darkTextSecondary;

    final colorScheme = ColorScheme(
      brightness: brightness,
      primary: AppColors.primary500,
      onPrimary: Colors.white,
      secondary: AppColors.careGreen,
      onSecondary: Colors.white,
      error: AppColors.error,
      onError: Colors.white,
      surface: surface,
      onSurface: bodyColor,
    );
    final base = ThemeData(useMaterial3: true, colorScheme: colorScheme);
    final textTheme = _textTheme(
      base.textTheme,
      bodyColor: bodyColor,
      secondaryColor: secondaryColor,
      brightness: brightness,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      textTheme: textTheme,
      primaryTextTheme: textTheme,
      scaffoldBackgroundColor: background,
      splashFactory: InkRipple.splashFactory,
      iconTheme: const IconThemeData(
        color: AppColors.icon,
        size: AppControlSize.icon,
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: surface,
        shadowColor: AppColors.shadow,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.md),
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        foregroundColor: bodyColor,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        surfaceTintColor: Colors.transparent,
        titleTextStyle: AppTextStyles.h4(color: bodyColor),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: surface,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.s16,
          vertical: AppSpacing.s12,
        ),
        labelStyle: AppTextStyles.label(
          color: isLight ? AppColors.label : AppColors.darkTextSecondary,
        ),
        hintStyle: AppTextStyles.body(color: secondaryColor),
        helperStyle: AppTextStyles.caption(color: secondaryColor),
        errorStyle: AppTextStyles.caption(color: AppColors.error),
        border: _inputBorder(border),
        enabledBorder: _inputBorder(border),
        focusedBorder: _inputBorder(AppColors.primary500, width: 1.5),
        errorBorder: _inputBorder(AppColors.error, width: 1.2),
        focusedErrorBorder: _inputBorder(AppColors.error, width: 1.5),
        disabledBorder: _inputBorder(
          isLight ? AppColors.surfaceVariant : AppColors.darkBorder,
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: isLight ? AppColors.textPrimary : AppColors.surface,
        contentTextStyle: AppTextStyles.bodyCompact(
          color: isLight ? Colors.white : AppColors.textPrimary,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.md),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(
            AppControlSize.minTouchTarget,
            AppControlSize.buttonHeight,
          ),
          foregroundColor: Colors.white,
          backgroundColor: AppColors.primary500,
          disabledForegroundColor: AppColors.textMuted,
          disabledBackgroundColor: AppColors.surfaceVariant,
          textStyle: AppTextStyles.button(),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.md),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(
            AppControlSize.minTouchTarget,
            AppControlSize.buttonHeight,
          ),
          foregroundColor: isLight ? AppColors.primary700 : Colors.white,
          disabledForegroundColor: AppColors.textMuted,
          side: BorderSide(
            color: isLight ? AppColors.borderStrong : AppColors.darkBorder,
          ),
          textStyle: AppTextStyles.button(
            color: isLight ? AppColors.primary700 : Colors.white,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadius.md),
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          minimumSize: const Size(
            AppControlSize.minTouchTarget,
            AppControlSize.minTouchTarget,
          ),
          foregroundColor: isLight ? AppColors.primary700 : Colors.white,
          textStyle: AppTextStyles.label(
            color: isLight ? AppColors.primary700 : Colors.white,
          ),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(
          minimumSize: const Size.square(AppControlSize.minTouchTarget),
          foregroundColor: isLight ? AppColors.icon : Colors.white,
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: surface,
        selectedColor: AppColors.primarySoft,
        disabledColor: isLight
            ? AppColors.surfaceVariant
            : AppColors.darkBorder,
        side: BorderSide(color: border),
        shape: const StadiumBorder(),
        labelStyle: AppTextStyles.label(color: secondaryColor),
        secondaryLabelStyle: AppTextStyles.label(
          color: isLight ? AppColors.primary700 : Colors.white,
        ),
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s12),
      ),
      dividerColor: border,
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return AppColors.primary500;
          }
          return Colors.transparent;
        }),
        side: BorderSide(color: border),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.checkbox),
        ),
      ),
    );
  }

  static OutlineInputBorder _inputBorder(Color color, {double width = 1}) =>
      OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppRadius.md),
        borderSide: BorderSide(color: color, width: width),
      );

  static TextTheme _textTheme(
    TextTheme base, {
    required Color bodyColor,
    required Color secondaryColor,
    required Brightness brightness,
  }) => base.copyWith(
    displayLarge: AppTextStyles.display(color: bodyColor),
    displayMedium: AppTextStyles.display(color: bodyColor),
    displaySmall: AppTextStyles.display(color: bodyColor),
    headlineLarge: AppTextStyles.h1(color: bodyColor),
    headlineMedium: AppTextStyles.h2(color: bodyColor),
    headlineSmall: AppTextStyles.h3(color: bodyColor),
    titleLarge: AppTextStyles.h4(color: bodyColor),
    titleMedium: AppTextStyles.bodyStrong(color: bodyColor),
    titleSmall: AppTextStyles.label(color: bodyColor),
    bodyLarge: AppTextStyles.body(color: bodyColor),
    bodyMedium: AppTextStyles.bodyCompact(color: secondaryColor),
    bodySmall: AppTextStyles.caption(color: secondaryColor),
    labelLarge: AppTextStyles.label(color: secondaryColor),
    labelMedium: AppTextStyles.captionStrong(
      color: brightness == Brightness.light
          ? AppColors.label
          : AppColors.darkTextSecondary,
    ),
    labelSmall: AppTextStyles.overline(color: secondaryColor),
  );
}
