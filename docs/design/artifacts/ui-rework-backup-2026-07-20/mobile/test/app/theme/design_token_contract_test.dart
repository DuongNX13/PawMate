import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_text_styles.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('PawMate Day 9 color contract', () {
    test('locks v0.27 brand and surface tokens', () {
      expect(AppColors.primary500, const Color(0xFFB54D1D));
      expect(AppColors.primary700, const Color(0xFF953604));
      expect(AppColors.primaryAccent, const Color(0xFFFF8A5B));
      expect(AppColors.primarySoft, const Color(0xFFFFECE6));
      expect(AppColors.background, const Color(0xFFFBF9F7));
      expect(AppColors.textPrimary, const Color(0xFF1B1C1B));
      expect(AppColors.textSecondary, const Color(0xFF57423A));
      expect(AppColors.careGreen, const Color(0xFF476550));
      expect(AppColors.border, const Color(0xFFE5DAD5));
    });

    test('keeps action and small-label contrast accessible', () {
      expect(
        _contrastRatio(Colors.white, AppColors.primary500),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        _contrastRatio(Colors.white, AppColors.primary700),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        _contrastRatio(AppColors.label, AppColors.background),
        greaterThanOrEqualTo(4.5),
      );
      expect(
        _contrastRatio(AppColors.careGreen, AppColors.surface),
        greaterThanOrEqualTo(4.5),
      );
    });
  });

  group('PawMate Day 9 scale contract', () {
    test('spacing scale is canonical and unique', () {
      const spacing = <double>[
        AppSpacing.s4,
        AppSpacing.s8,
        AppSpacing.s12,
        AppSpacing.s16,
        AppSpacing.s24,
        AppSpacing.s32,
        AppSpacing.s48,
        AppSpacing.s64,
      ];
      expect(spacing, <double>[4, 8, 12, 16, 24, 32, 48, 64]);
      expect(spacing.toSet().length, spacing.length);
    });

    test('radii use canonical scale plus named exceptions', () {
      expect(AppRadius.checkbox, 4);
      expect(AppRadius.sm, 8);
      expect(AppRadius.md, 12);
      expect(AppRadius.lg, 16);
      expect(AppRadius.navActive, 22);
      expect(AppRadius.xl, 24);
      expect(AppRadius.mapPreview, 32);
      expect(AppRadius.pill, 999);
    });

    test('shadows match native Figma effect styles', () {
      final soft = AppShadows.soft.single;
      final raised = AppShadows.raised.single;

      expect(soft.color, const Color(0x140F172A));
      expect(soft.blurRadius, 10);
      expect(soft.offset, const Offset(0, 4));
      expect(raised.color, const Color(0x140F172A));
      expect(raised.blurRadius, 24);
      expect(raised.offset, const Offset(0, 8));
    });
  });

  group('PawMate Day 9 typography contract', () {
    test('locks the complete Be Vietnam Pro type scale', () {
      _expectStyle(AppTextStyles.display(), 32, 40, FontWeight.w700);
      _expectStyle(AppTextStyles.h1(), 28, 36, FontWeight.w700);
      _expectStyle(AppTextStyles.h2(), 24, 32, FontWeight.w700);
      _expectStyle(AppTextStyles.h3(), 20, 28, FontWeight.w700);
      _expectStyle(AppTextStyles.h4(), 18, 28, FontWeight.w700);
      _expectStyle(AppTextStyles.body(), 16, 24, FontWeight.w400);
      _expectStyle(AppTextStyles.bodyStrong(), 16, 24, FontWeight.w600);
      _expectStyle(AppTextStyles.label(), 14, 20, FontWeight.w600);
      _expectStyle(AppTextStyles.button(), 14, 20, FontWeight.w700);
      _expectStyle(AppTextStyles.caption(), 12, 18, FontWeight.w400);
      _expectStyle(AppTextStyles.overline(), 11, 16, FontWeight.w700);
      _expectStyle(AppTextStyles.micro(), 10, 15, FontWeight.w700);
      _expectStyle(AppTextStyles.nav(), 13, 18, FontWeight.w500);
      _expectStyle(AppTextStyles.navActive(), 13, 18, FontWeight.w600);
    });

    test('Material theme maps to the canonical scale without Inter', () {
      final theme = AppTheme.light();
      final styles = <TextStyle?>[
        theme.textTheme.displaySmall,
        theme.textTheme.headlineLarge,
        theme.textTheme.headlineMedium,
        theme.textTheme.headlineSmall,
        theme.textTheme.titleLarge,
        theme.textTheme.titleMedium,
        theme.textTheme.bodyLarge,
        theme.textTheme.bodyMedium,
        theme.textTheme.bodySmall,
        theme.textTheme.labelLarge,
        theme.textTheme.labelMedium,
        theme.textTheme.labelSmall,
      ];

      expect(styles, everyElement(isNotNull));
      for (final style in styles.whereType<TextStyle>()) {
        expect(style.fontFamily?.toLowerCase(), isNot(contains('inter')));
        expect(style.letterSpacing, anyOf(isNull, 0));
      }
      expect(theme.textTheme.headlineLarge?.fontSize, 28);
      expect(theme.textTheme.headlineMedium?.fontSize, 24);
      expect(theme.textTheme.headlineSmall?.fontSize, 20);
      expect(theme.textTheme.titleLarge?.fontSize, 18);
      expect(theme.textTheme.bodyLarge?.fontSize, 16);
      expect(theme.textTheme.bodyMedium?.fontSize, 14);
      expect(theme.textTheme.bodySmall?.fontSize, 12);
    });
  });

  test('Material control defaults honor the primitive contract', () {
    final theme = AppTheme.light();
    final states = <WidgetState>{};
    final filledStyle = theme.filledButtonTheme.style!;
    final outlinedStyle = theme.outlinedButtonTheme.style!;

    expect(
      filledStyle.minimumSize?.resolve(states),
      const Size(AppControlSize.minTouchTarget, AppControlSize.buttonHeight),
    );
    expect(
      outlinedStyle.minimumSize?.resolve(states),
      const Size(AppControlSize.minTouchTarget, AppControlSize.buttonHeight),
    );
    expect(_radiusOf(filledStyle.shape?.resolve(states)), AppRadius.md);
    expect(_radiusOf(theme.inputDecorationTheme.enabledBorder), AppRadius.md);
    expect(_radiusOf(theme.cardTheme.shape), AppRadius.md);
  });
}

void _expectStyle(
  TextStyle style,
  double fontSize,
  double lineHeight,
  FontWeight weight,
) {
  expect(style.fontFamily?.toLowerCase(), isNot(contains('inter')));
  expect(style.fontSize, fontSize);
  expect(style.height, closeTo(lineHeight / fontSize, 0.0001));
  expect(style.fontWeight, weight);
  expect(style.letterSpacing, 0);
}

double? _radiusOf(ShapeBorder? shape) {
  if (shape is RoundedRectangleBorder) {
    return shape.borderRadius.resolve(TextDirection.ltr).topLeft.x;
  }
  if (shape is OutlineInputBorder) {
    return shape.borderRadius.topLeft.x;
  }
  return null;
}

double _contrastRatio(Color foreground, Color background) {
  final foregroundLum = foreground.computeLuminance();
  final backgroundLum = background.computeLuminance();
  final lighter = foregroundLum > backgroundLum ? foregroundLum : backgroundLum;
  final darker = foregroundLum > backgroundLum ? backgroundLum : foregroundLum;
  return (lighter + 0.05) / (darker + 0.05);
}
