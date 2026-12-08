import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/pawmate_app.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';
import 'package:pawmate_mobile/features/onboarding/presentation/onboarding_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../test_support/ui_test_helpers.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    FlutterSecureStorage.setMockInitialValues({});
  });

  testWidgets('onboarding validates required name and age range', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    await tester.pumpWidget(const ProviderScope(child: PawMateApp()));
    await tester.pumpAndSettle();

    await tester.enterText(
      _fieldWithin(const Key('onboarding-age-field')),
      '51',
    );
    await tester.ensureVisible(
      find.byKey(const Key('onboarding-continue-button')),
    );
    await tester.tap(find.byKey(const Key('onboarding-continue-button')));
    await tester.pumpAndSettle();

    expect(find.text('Vui lòng nhập tên thú cưng'), findsOneWidget);
    expect(find.text('Tuổi phải là số từ 0 đến 50'), findsOneWidget);
    expect(find.text('Hãy cùng làm quen với bạn thân của bạn'), findsOneWidget);
    expect(find.text('Tạo tài khoản'), findsNothing);
    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getBool('hasSeenOnboarding'), isNot(true));
    expectNoFlutterOverflow(tester);
  });

  testWidgets('onboarding restores local draft and skip opens login', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({
      'onboardingDraftPetName': 'Mochi',
      'onboardingDraftBreed': 'Mèo tam thể',
      'onboardingDraftAge': '2',
    });
    await setTestViewport(tester, size: const Size(390, 844));
    await tester.pumpWidget(const ProviderScope(child: PawMateApp()));
    await tester.pumpAndSettle();

    expect(
      tester
          .widget<TextFormField>(
            _fieldWithin(const Key('onboarding-pet-name-field')),
          )
          .controller
          ?.text,
      'Mochi',
    );
    expect(
      tester
          .widget<TextFormField>(
            _fieldWithin(const Key('onboarding-breed-field')),
          )
          .controller
          ?.text,
      'Mèo tam thể',
    );
    expect(
      tester
          .widget<TextFormField>(
            _fieldWithin(const Key('onboarding-age-field')),
          )
          .controller
          ?.text,
      '2',
    );

    await tester.ensureVisible(
      find.byKey(const Key('onboarding-login-button')),
    );
    await tester.tap(find.byKey(const Key('onboarding-login-button')));
    await tester.pumpAndSettle();

    expect(find.text('Mừng bạn đã trở lại'), findsOneWidget);
    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getBool('hasSeenOnboarding'), isTrue);
    expect(prefs.getString('onboardingDraftPetName'), 'Mochi');
    expectNoFlutterOverflow(tester);
  });

  testWidgets('onboarding remains usable with enlarged text', (tester) async {
    final semantics = tester.ensureSemantics();
    await setTestViewport(tester, size: const Size(320, 568));
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: testTextScaleBuilder(2),
          home: const OnboardingScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Hãy cùng làm quen với bạn thân của bạn'), findsOneWidget);
    expect(
      find.bySemanticsLabel(
        'Minh họa chó cưng cho bước thiết lập hồ sơ thú cưng',
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('onboarding-progress-rails')), findsNothing);

    expect(find.byKey(const Key('onboarding-photo-picker')), findsNothing);

    for (final key in const [
      ValueKey('onboarding-continue-button'),
      ValueKey('onboarding-login-button'),
    ]) {
      final button = find.byKey(key);
      await tester.ensureVisible(button);
      await tester.pumpAndSettle();
      expect(tester.getSize(button).height, greaterThanOrEqualTo(48));
      expectNoFlutterOverflow(tester);
    }

    expect(find.bySemanticsLabel('Tiếp tục'), findsOneWidget);
    expect(
      find.bySemanticsLabel('Đã có tài khoản? Đăng ký hoặc đăng nhập'),
      findsOneWidget,
    );
    for (final entry in {
      Key('onboarding-pet-name-field'): 'TÊN THÚ CƯNG, bắt buộc',
      Key('onboarding-breed-field'): 'GIỐNG',
      Key('onboarding-age-field'): 'TUỔI (NĂM)',
    }.entries) {
      final fieldSemantics = tester
          .getSemantics(
            find.descendant(
              of: find.byKey(entry.key),
              matching: find.byType(EditableText),
            ),
          )
          .getSemanticsData();
      expect(fieldSemantics.label, contains(entry.value));
      expect(fieldSemantics.flagsCollection.isTextField, isTrue);
    }
    expectNoFlutterOverflow(tester);
    semantics.dispose();
  });

  testWidgets('Day 90 compacts the onboarding hero on a small phone', (
    tester,
  ) async {
    final semantics = tester.ensureSemantics();
    await setTestViewport(tester, size: const Size(320, 568));
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.light(),
          home: const OnboardingScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final hero = find.bySemanticsLabel(
      'Minh họa chó cưng cho bước thiết lập hồ sơ thú cưng',
    );
    expect(tester.getSize(hero).height, lessThanOrEqualTo(240));
    expectNoFlutterOverflow(tester);
    semantics.dispose();
  });

  testWidgets(
    'onboarding keeps the final field and actions reachable with large text and keyboard',
    (tester) async {
      await setTestViewport(tester, size: const Size(320, 568));
      await tester.pumpWidget(
        ProviderScope(
          child: MaterialApp(
            theme: AppTheme.light(),
            builder: testTextScaleBuilder(2),
            home: const OnboardingScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final ageField = _fieldWithin(const Key('onboarding-age-field'));
      await tester.ensureVisible(ageField);
      await tester.tap(ageField);
      await tester.enterText(ageField, '2');
      await setKeyboardInset(tester, bottom: 300);

      await tester.ensureVisible(ageField);
      await tester.pumpAndSettle();
      expect(tester.getBottomRight(ageField).dy, lessThanOrEqualTo(268));

      final continueButton = find.byKey(
        const ValueKey('onboarding-continue-button'),
      );
      await tester.ensureVisible(continueButton);
      await tester.pumpAndSettle();
      expect(tester.getBottomRight(continueButton).dy, lessThanOrEqualTo(268));
      expectNoFlutterOverflow(tester);
    },
  );

  testWidgets('onboarding omits progress rails under a system top inset', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(padding: const EdgeInsets.only(top: 32)),
            child: child!,
          ),
          home: const OnboardingScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('onboarding-progress-rails')), findsNothing);
    expect(
      find.bySemanticsLabel(
        'Minh họa chó cưng cho bước thiết lập hồ sơ thú cưng',
      ),
      findsOneWidget,
    );
    expect(find.byKey(const Key('onboarding-photo-picker')), findsNothing);
    expectNoFlutterOverflow(tester);
  });

  testWidgets('onboarding follows the approved P1-01 visual contract', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.light(),
          home: const OnboardingScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final description = tester.widget<Text>(
      find.text(
        'Hãy chia sẻ một chút về bé để chúng tôi có thể chăm sóc bé tốt nhất.',
      ),
    );
    expect(description.style?.fontSize, 15);
    expect(description.style?.height, closeTo(23 / 15, 0.001));
    expect(description.style?.fontWeight, FontWeight.w400);
    expect(description.style?.color, AppColors.textSecondary);

    for (final key in const [
      Key('onboarding-pet-name-field'),
      Key('onboarding-breed-field'),
      Key('onboarding-age-field'),
    ]) {
      final field = tester.widget<TextField>(
        find.descendant(of: find.byKey(key), matching: find.byType(TextField)),
      );
      expect(field.decoration?.filled, isTrue);
      expect(field.decoration?.fillColor, AppColors.surface);
    }

    // Figma v0.34 P1-01: no photo picker, centered copy under the paw mark,
    // example-free hints and the sign-in link below Continue.
    expect(find.byKey(const Key('onboarding-photo-picker')), findsNothing);
    expect(find.byKey(const Key('onboarding-paw-mark')), findsOneWidget);
    expect(description.textAlign, TextAlign.center);
    final title = tester.widget<Text>(
      find.text('Hãy cùng làm quen với bạn thân của bạn'),
    );
    expect(title.textAlign, TextAlign.center);
    for (final hint in const ['LuLu', 'Golden', '2']) {
      expect(find.widgetWithText(TextField, hint), findsOneWidget);
    }
    expect(find.textContaining('vd:'), findsNothing);
    expect(
      find.text('Đã có tài khoản? Đăng ký hoặc đăng nhập'),
      findsOneWidget,
    );
    final continueRect = tester.getRect(
      find.byKey(const ValueKey('onboarding-continue-button')),
    );
    final loginRect = tester.getRect(
      find.byKey(const ValueKey('onboarding-login-button')),
    );
    expect(loginRect.top, greaterThan(continueRect.bottom));
    expectNoFlutterOverflow(tester);
  });

  // iPhone 14 Pro on Appetize: 393x852 with no reported bottom inset.
  testWidgets('login link stays on the first screen at 393x852', (
    tester,
  ) async {
    const screen = Size(393, 852);
    await setTestViewport(tester, size: screen);
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(
          theme: AppTheme.light(),
          home: const OnboardingScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final loginRect = tester.getRect(
      find.byKey(const ValueKey('onboarding-login-button')),
    );
    expect(loginRect.bottom, lessThanOrEqualTo(screen.height));
    expectNoFlutterOverflow(tester);
  });
}

Finder _fieldWithin(Key key) {
  return find.descendant(
    of: find.byKey(key),
    matching: find.byType(TextFormField),
  );
}
