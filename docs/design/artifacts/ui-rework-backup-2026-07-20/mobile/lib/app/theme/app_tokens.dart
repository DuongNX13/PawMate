import 'package:flutter/material.dart';

/// Canonical PawMate v1 visual tokens.
///
/// Values are locked from Figma v0.27 representative frames, with the Day 1
/// design-system rules and WCAG contrast checks used to resolve drift.
class AppColors {
  static const primary500 = Color(0xFFB54D1D);
  static const primary700 = Color(0xFF953604);
  static const primaryAccent = Color(0xFFFF8A5B);
  static const primarySoft = Color(0xFFFFECE6);

  static const background = Color(0xFFFBF9F7);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceMuted = Color(0xFFF5F3F1);
  static const surfaceContainer = Color(0xFFEFEDEC);
  static const surfaceVariant = Color(0xFFEAE8E6);
  static const border = Color(0xFFE5DAD5);
  static const borderStrong = Color(0xFFDEC0B6);

  static const textPrimary = Color(0xFF1B1C1B);
  static const textSecondary = Color(0xFF57423A);
  static const textMuted = Color(0xFF8A7269);

  // Accessibility override for small labels on light surfaces. Figma's
  // #8A7269 remains textMuted because it does not reach 4.5:1 at small sizes.
  static const label = Color(0xFF6B554C);
  static const icon = Color(0xFF57423A);

  static const navActive = primary500;
  static const navInactiveIcon = Color(0xFFC06C4F);
  static const navInactiveLabel = textSecondary;

  static const careGreen = Color(0xFF476550);
  static const careGreenStrong = Color(0xFF304D39);
  static const careGreenSoft = Color(0xFFC9EBD0);

  // Compatibility aliases. Feature code migrates to careGreen* during its
  // scheduled feature day; new code must use the semantic names above.
  @Deprecated('Use AppColors.careGreen.')
  static const secondary500 = careGreen;

  @Deprecated('Use AppColors.careGreenSoft.')
  static const secondarySoft = careGreenSoft;

  static const success = Color(0xFF4D6B56);
  static const successSoft = careGreenSoft;
  static const warning = Color(0xFFB88700);
  static const warningSoft = Color(0xFFFFF6D5);

  @Deprecated('Use AppColors.warningSoft.')
  static const tertiarySoft = warningSoft;

  static const error = Color(0xFFBA1A1A);
  static const errorSoft = Color(0xFFFFDAD6);

  static const shadow = Color(0x140F172A);
  static const darkBackground = Color(0xFF171411);
  static const darkSurface = Color(0xFF25211E);
  static const darkBorder = Color(0xFF4C3D36);
  static const darkTextSecondary = Color(0xFFD8C2B8);
}

class AppSpacing {
  static const s4 = 4.0;
  static const s8 = 8.0;
  static const s12 = 12.0;
  static const s16 = 16.0;
  static const s24 = 24.0;
  static const s32 = 32.0;
  static const s48 = 48.0;
  static const s64 = 64.0;
}

class AppRadius {
  static const checkbox = 4.0;
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const navActive = 22.0;
  static const xl = 24.0;
  static const mapPreview = 32.0;
  static const pill = 999.0;

  // Kept only so the existing Vet map compiles before its scheduled migration.
  @Deprecated('Use AppRadius.mapPreview.')
  static const xxl = mapPreview;
}

class AppControlSize {
  static const minTouchTarget = 48.0;
  static const buttonHeight = 48.0;
  static const inputHeight = 48.0;
  static const chipHeight = 32.0;
  static const icon = 24.0;
  static const bottomNavHeight = 88.0;
  static const bottomNavIcon = 24.0;
  static const fixedCtaBarMinHeight = 72.0;
}

class AppShadows {
  static const soft = [
    BoxShadow(color: AppColors.shadow, blurRadius: 10, offset: Offset(0, 4)),
  ];

  static const raised = [
    BoxShadow(color: AppColors.shadow, blurRadius: 24, offset: Offset(0, 8)),
  ];
}

/// Transitional gradients retained for legacy screens only.
///
/// New primary actions use a solid [AppColors.primary500] fill.
class AppGradients {
  static const primary = LinearGradient(
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
    colors: [AppColors.primary500, AppColors.primaryAccent],
  );

  static const hero = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AppColors.surfaceMuted, AppColors.primarySoft],
  );

  static const adoption = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [AppColors.careGreenSoft, AppColors.surface],
  );
}
