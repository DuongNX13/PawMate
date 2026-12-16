import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_auth_layout.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../../../core/widgets/pawmate_text_field.dart';
import '../../../core/widgets/pawmate_skeleton.dart';
import '../application/onboarding_pet_draft_store.dart';

const double _minHeroHeight = 170;
const double _fitMinScreenHeight = 700;
// The card is drawn 12 pt up over the hero, so it ends 12 pt above its slot.
const double _cardOverlap = 12;

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  // Shared with the store that hands this draft to the first pet form.
  static const _petNameKey =
      SharedPreferencesOnboardingPetDraftStore.petNameKey;
  static const _breedKey = SharedPreferencesOnboardingPetDraftStore.breedKey;
  static const _ageKey = SharedPreferencesOnboardingPetDraftStore.ageKey;
  static const _photoPathKey =
      SharedPreferencesOnboardingPetDraftStore.photoPathKey;

  final _formKey = GlobalKey<FormState>();
  final _petNameController = TextEditingController();
  final _breedController = TextEditingController();
  final _ageController = TextEditingController();

  final _cardKey = GlobalKey();
  double? _cardHeight;

  String? _photoPath;
  String? _draftError;
  bool _isSubmitting = false;
  bool _isRestoringDraft = true;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_syncScrolled);
    unawaited(_restoreDraft());
  }

  Future<void> _restoreDraft() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      if (!mounted) return;

      _petNameController.text = prefs.getString(_petNameKey) ?? '';
      _breedController.text = prefs.getString(_breedKey) ?? '';
      _ageController.text = prefs.getString(_ageKey) ?? '';
      final savedPhotoPath = prefs.getString(_photoPathKey);
      setState(() {
        _photoPath = _isReadableFile(savedPhotoPath) ? savedPhotoPath : null;
        _draftError = null;
        _isRestoringDraft = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _draftError =
            'Không thể khôi phục thông tin đã nhập. Bạn vẫn có thể tiếp tục.';
        _isRestoringDraft = false;
      });
    }
  }

  bool _isReadableFile(String? path) {
    if (path == null || path.trim().isEmpty) return false;
    try {
      return File(path).existsSync();
    } catch (_) {
      return false;
    }
  }

  String? _validatePetName(String? value) {
    final name = (value ?? '').trim();
    if (name.isEmpty) return 'Vui lòng nhập tên thú cưng';
    if (name.length > 50) return 'Tên thú cưng tối đa 50 ký tự';
    return null;
  }

  String? _validateBreed(String? value) {
    if ((value ?? '').trim().length > 80) return 'Giống tối đa 80 ký tự';
    return null;
  }

  String? _validateAge(String? value) {
    final ageText = (value ?? '').trim();
    if (ageText.isEmpty) return null;
    final age = int.tryParse(ageText);
    if (age == null || age < 0 || age > 50) {
      return 'Tuổi phải là số từ 0 đến 50';
    }
    return null;
  }

  Future<void> _persistDraft({required bool markOnboardingSeen}) async {
    final prefs = await SharedPreferences.getInstance();
    final draftResults = <bool>[
      await prefs.setString(_petNameKey, _petNameController.text.trim()),
      await prefs.setString(_breedKey, _breedController.text.trim()),
      await prefs.setString(_ageKey, _ageController.text.trim()),
      if (_photoPath == null || _photoPath!.trim().isEmpty)
        await prefs.remove(_photoPathKey)
      else
        await prefs.setString(_photoPathKey, _photoPath!),
    ];
    if (draftResults.any((saved) => !saved)) {
      throw StateError('Unable to persist onboarding draft.');
    }
    if (markOnboardingSeen && !await prefs.setBool('hasSeenOnboarding', true)) {
      throw StateError('Unable to finish onboarding.');
    }
  }

  Future<void> _finishOnboarding({
    required String nextRoute,
    required bool validate,
  }) async {
    if (_isSubmitting || _isRestoringDraft) return;
    if (validate && !(_formKey.currentState?.validate() ?? false)) return;

    FocusScope.of(context).unfocus();
    setState(() {
      _isSubmitting = true;
      _draftError = null;
    });

    try {
      await _persistDraft(markOnboardingSeen: true);
      if (mounted) context.go(nextRoute);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _draftError =
            'Chưa thể lưu thông tin của bạn. Vui lòng thử lại để tránh mất dữ liệu.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
        });
      }
    }
  }

  // ANDROID-STRESS-Onboarding: the hero sits under a transparent status bar,
  // so once the form scrolls a scrim keeps text out of that band.
  final _scrollController = ScrollController();
  final _scrolled = ValueNotifier<bool>(false);

  void _syncScrolled() {
    _scrolled.value = _scrollController.offset > 0;
  }

  @override
  void dispose() {
    _scrollController
      ..removeListener(_syncScrolled)
      ..dispose();
    _scrolled.dispose();
    _petNameController.dispose();
    _breedController.dispose();
    _ageController.dispose();
    super.dispose();
  }

  Widget _buildHeroImage(File? selectedPhoto) {
    if (_isRestoringDraft) {
      return Semantics(
        key: const Key('onboarding-draft-loading'),
        label: 'Đang khôi phục thông tin thú cưng đã nhập',
        liveRegion: true,
        child: const PawMateSkeleton(
          width: double.infinity,
          height: double.infinity,
        ),
      );
    }
    const semanticLabel = 'Minh họa chó cưng cho bước thiết lập hồ sơ thú cưng';
    final fallback = Image.asset(
      'assets/images/auth/onboarding_dog.png',
      fit: BoxFit.cover,
      errorBuilder: (context, error, stackTrace) => const _AuthImageFallback(
        icon: Icons.pets_rounded,
        semanticLabel: semanticLabel,
      ),
    );
    final image = selectedPhoto == null
        ? fallback
        : Image.file(
            selectedPhoto,
            fit: BoxFit.cover,
            errorBuilder: (context, error, stackTrace) => fallback,
          );

    return Semantics(
      image: true,
      label: semanticLabel,
      child: ExcludeSemantics(child: image),
    );
  }

  void _measureCard() {
    if (!mounted) return;
    final height = _cardKey.currentContext?.size?.height;
    if (height == null) return;
    final previous = _cardHeight;
    if (previous != null && (previous - height).abs() < 1) return;
    setState(() => _cardHeight = height);
  }

  @override
  Widget build(BuildContext context) {
    final selectedPhoto = _photoPath == null ? null : File(_photoPath!);
    // The iPhone home bar takes space from the bottom (the goldens have no
    // inset, so they missed it). The hero and the card's bottom padding give
    // that space back so the login link stays on the first screen.
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final hasHomeBar = bottomInset > 0;
    final baseHero = PawMateAuthLayout.heroHeight(
      context,
      widthFactor: 0.7,
      min: 220,
      max: 310,
      keyboard: 128,
    );
    // Fonts on a real device can run taller than in tests, so measure the
    // laid-out card and let the hero take only the height left above it.
    final cardHeight = _cardHeight;
    final fitHero = cardHeight == null
        ? baseHero - bottomInset
        : MediaQuery.sizeOf(context).height -
              bottomInset -
              cardHeight +
              _cardOverlap;
    // Some simulators (Appetize) report no bottom inset, so fitting cannot
    // depend on the home bar; small phones keep their approved compact hero.
    final fitsToScreen =
        !PawMateAuthLayout.hasKeyboard(context) &&
        (hasHomeBar || MediaQuery.sizeOf(context).height >= _fitMinScreenHeight);
    final heroHeight = fitsToScreen
        ? fitHero.clamp(_minHeroHeight, baseHero).toDouble()
        : baseHero;
    if (fitsToScreen) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _measureCard());
    }
    final cardBottomPadding = hasHomeBar ? 8.0 : 28.0;
    final sectionGap = PawMateAuthLayout.sectionGap(
      context,
      regular: 32,
      compact: 20,
    );
    final fieldGap = PawMateAuthLayout.sectionGap(
      context,
      regular: 12,
      compact: 10,
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          SafeArea(
            top: false,
            child: SingleChildScrollView(
              controller: _scrollController,
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              child: Column(
                children: [
                  AnimatedContainer(
                    key: const ValueKey('onboarding-responsive-hero'),
                    duration: const Duration(milliseconds: 180),
                    curve: Curves.easeOutCubic,
                    height: heroHeight,
                    child: Stack(
                      children: [
                        Positioned.fill(child: _buildHeroImage(selectedPhoto)),
                      ],
                    ),
                  ),
                  Transform.translate(
                    offset: const Offset(0, -_cardOverlap),
                    child: Container(
                      key: _cardKey,
                      width: double.infinity,
                      decoration: const BoxDecoration(
                        color: AppColors.background,
                        borderRadius: BorderRadius.vertical(
                          top: Radius.circular(28),
                        ),
                      ),
                      padding: EdgeInsets.fromLTRB(20, 18, 0, cardBottomPadding),
                      child: Form(
                        key: _formKey,
                        autovalidateMode: AutovalidateMode.onUserInteraction,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Align(
                              alignment: Alignment.centerLeft,
                              child: Icon(
                                Icons.pets_rounded,
                                key: Key('onboarding-paw-mark'),
                                size: 22,
                                color: AppColors.primary500,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Padding(
                              padding: const EdgeInsets.only(right: 20),
                              child: Text(
                                'Hãy cùng làm quen với bạn thân của bạn',
                                textAlign: TextAlign.center,
                                style: AppTextStyles.h1(
                                  color: AppColors.primary500,
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                            Padding(
                              padding: const EdgeInsets.only(right: 20),
                              child: Text(
                                'Hãy chia sẻ một chút về bé để chúng tôi có thể chăm sóc bé tốt nhất.',
                                textAlign: TextAlign.center,
                                style: AppTextStyles.body(
                                  color: AppColors.textSecondary,
                                ),
                              ),
                            ),
                            SizedBox(height: sectionGap),
                            Padding(
                              padding: const EdgeInsets.only(right: 20),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  PawMateTextField(
                                    key: const Key('onboarding-pet-name-field'),
                                    controller: _petNameController,
                                    label: 'TÊN THÚ CƯNG',
                                    hintText: 'LuLu',
                                    isRequired: true,
                                    showRequiredIndicator: false,
                                    enabled:
                                        !_isSubmitting && !_isRestoringDraft,
                                    labelStyle: AppTextStyles.captionStrong(),
                                    labelSpacing: AppSpacing.s4,
                                    fillColor: AppColors.surface,
                                    contentPadding: const EdgeInsets.symmetric(
                                      horizontal: 16,
                                      vertical: 18,
                                    ),
                                    textInputAction: TextInputAction.next,
                                    validator: _validatePetName,
                                    inputFormatters: [
                                      LengthLimitingTextInputFormatter(50),
                                    ],
                                  ),
                                  SizedBox(height: fieldGap),
                                  PawMateTextField(
                                    key: const Key('onboarding-breed-field'),
                                    controller: _breedController,
                                    label: 'GIỐNG',
                                    hintText: 'Golden',
                                    enabled:
                                        !_isSubmitting && !_isRestoringDraft,
                                    labelStyle: AppTextStyles.captionStrong(),
                                    labelSpacing: AppSpacing.s4,
                                    fillColor: AppColors.surface,
                                    contentPadding: const EdgeInsets.symmetric(
                                      horizontal: 16,
                                      vertical: 18,
                                    ),
                                    textInputAction: TextInputAction.next,
                                    validator: _validateBreed,
                                    inputFormatters: [
                                      LengthLimitingTextInputFormatter(80),
                                    ],
                                  ),
                                  SizedBox(height: fieldGap),
                                  PawMateTextField(
                                    key: const Key('onboarding-age-field'),
                                    controller: _ageController,
                                    label: 'TUỔI (NĂM)',
                                    hintText: '2',
                                    enabled:
                                        !_isSubmitting && !_isRestoringDraft,
                                    labelStyle: AppTextStyles.captionStrong(),
                                    labelSpacing: AppSpacing.s4,
                                    fillColor: AppColors.surface,
                                    contentPadding: const EdgeInsets.symmetric(
                                      horizontal: 16,
                                      vertical: 18,
                                    ),
                                    keyboardType: TextInputType.number,
                                    textInputAction: TextInputAction.done,
                                    validator: _validateAge,
                                    inputFormatters: [
                                      FilteringTextInputFormatter.digitsOnly,
                                      LengthLimitingTextInputFormatter(2),
                                    ],
                                  ),
                                  if (_draftError != null) ...[
                                    const SizedBox(height: 18),
                                    _OnboardingErrorBanner(
                                      message: _draftError!,
                                    ),
                                  ],
                                  SizedBox(height: fieldGap),
                                  PawMateButton(
                                    key: const ValueKey(
                                      'onboarding-continue-button',
                                    ),
                                    label: 'Tiếp tục',
                                    isLoading: _isSubmitting,
                                    onPressed:
                                        _isSubmitting || _isRestoringDraft
                                        ? null
                                        : () => unawaited(
                                            _finishOnboarding(
                                              nextRoute: '/auth/register',
                                              validate: true,
                                            ),
                                          ),
                                  ),
                                  const SizedBox(height: 6),
                                  // A text link, not a fixed-height button:
                                  // at large text sizes it must wrap.
                                  TextButton(
                                    key: const ValueKey(
                                      'onboarding-login-button',
                                    ),
                                    style: TextButton.styleFrom(
                                      minimumSize: const Size.fromHeight(48),
                                      foregroundColor: AppColors.primary500,
                                    ),
                                    onPressed:
                                        _isSubmitting || _isRestoringDraft
                                        ? null
                                        : () => unawaited(
                                            _finishOnboarding(
                                              nextRoute: '/auth/login',
                                              validate: false,
                                            ),
                                          ),
                                    child: Text(
                                      'Đã có tài khoản? Đăng ký hoặc đăng nhập',
                                      textAlign: TextAlign.center,
                                      // 14 pt keeps it on one line from
                                      // 360 pt wide, as in Figma.
                                      style: AppTextStyles.bodyStrong(
                                        color: AppColors.primary500,
                                      ).copyWith(fontSize: 14),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            height: MediaQuery.paddingOf(context).top,
            child: IgnorePointer(
              child: ValueListenableBuilder<bool>(
                valueListenable: _scrolled,
                builder: (context, scrolled, _) => AnimatedOpacity(
                  key: const Key('onboarding-status-bar-scrim'),
                  opacity: scrolled ? 1 : 0,
                  duration: AppMotion.fast,
                  child: const ColoredBox(color: AppColors.background),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _OnboardingErrorBanner extends StatelessWidget {
  const _OnboardingErrorBanner({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      label: message,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        decoration: BoxDecoration(
          color: AppColors.errorSoft,
          border: Border.all(color: AppColors.error),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(Icons.info_outline_rounded, color: AppColors.error),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                message,
                style: AppTextStyles.body(
                  color: AppColors.error,
                ).copyWith(fontWeight: FontWeight.w600),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AuthImageFallback extends StatelessWidget {
  const _AuthImageFallback({required this.icon, required this.semanticLabel});

  final IconData icon;
  final String semanticLabel;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      image: true,
      label: semanticLabel,
      child: ExcludeSemantics(
        child: ColoredBox(
          color: AppColors.careGreenSoft,
          child: Center(
            child: Icon(icon, size: 64, color: AppColors.primary500),
          ),
        ),
      ),
    );
  }
}
