import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../app/theme/app_text_styles.dart';
import '../../../../app/theme/app_tokens.dart';
import '../../../../core/widgets/pawmate_button.dart';
import '../../../rescue/domain/rescue_case_models.dart';
import '../../../vets/domain/vet_models.dart';
import '../../../vets/presentation/vet_actions.dart';
import '../../application/home_highlights_provider.dart';

const _homeCardRadius = 18.0;
const _homeImageRadius = 14.0;
const _clinicImageCompactHeight = 82.0;
const _clinicImageExpandedHeight = 96.0;
// Keeps the icon clear of the action button over the compact image.
const _clinicIconCompactAlignment = Alignment(0, -0.85);

bool _usesExpandedText(BuildContext context) =>
    MediaQuery.textScalerOf(context).scale(1) >
    AppControlSize.compactButtonMaxTextScale;

/// Text shown on the home banner for one open rescue case.
String homeRescueAlertText(RescueCaseSummary rescueCase) {
  final description = rescueCase.breedOrColor?.trim();
  final subject = description == null || description.isEmpty
      ? rescueCase.petName
      : '${rescueCase.petName} ($description)';
  return 'Mất $subject tại ${rescueCase.publicLocation.areaLabel}';
}

/// Rating line backed by PawMate reviews; null when there are none.
String? homeClinicRatingText(VetSummary vet) {
  final rating = vet.averageRating;
  if (rating == null || vet.reviewCount <= 0) return null;
  final value = rating.toStringAsFixed(1).replaceAll('.', ',');
  return '★ $value · ${vet.reviewCount} đánh giá';
}

/// Emergency banner for the newest missing pet. Renders nothing when there is
/// no open case, Rescue is turned off, or the request fails.
class HomeRescueAlertSlot extends ConsumerWidget {
  const HomeRescueAlertSlot({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final rescueCase = ref
        .watch(homeRescueAlertProvider)
        .maybeWhen(data: (value) => value, orElse: () => null);
    if (rescueCase == null) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.only(bottom: AppSpacing.s12),
      child: _HomeRescueAlertBanner(
        alert: homeRescueAlertText(rescueCase),
        onTap: () => context.push('/rescue/${rescueCase.caseId}'),
      ),
    );
  }
}

class _HomeRescueAlertBanner extends StatelessWidget {
  const _HomeRescueAlertBanner({required this.alert, required this.onTap});

  final String alert;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final expanded = _usesExpandedText(context);
    return Semantics(
      button: true,
      label: 'Tin khẩn cấp. $alert',
      onTap: onTap,
      child: ExcludeSemantics(
        child: Material(
          color: AppColors.primary500,
          borderRadius: BorderRadius.circular(16),
          child: InkWell(
            key: const Key('home-rescue-alert-card'),
            onTap: onTap,
            borderRadius: BorderRadius.circular(16),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 20),
              child: Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.18),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(
                      Icons.campaign_rounded,
                      color: Colors.white,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'TIN KHẨN CẤP',
                          style: AppTextStyles.micro(
                            color: AppColors.white.withValues(alpha: 0.82),
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          alert,
                          maxLines: expanded ? null : 2,
                          overflow: expanded ? null : TextOverflow.ellipsis,
                          style: AppTextStyles.captionStrong(
                            color: AppColors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right_rounded, color: Colors.white),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Clinic card on the home screen. Shows a clinic from the vet directory, or a
/// plain way into the map while the directory is loading or unavailable.
class HomeClinicCard extends ConsumerWidget {
  const HomeClinicCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final vet = ref
        .watch(homeFeaturedVetProvider)
        .maybeWhen(data: (value) => value, orElse: () => null);
    if (vet == null) {
      return _ClinicCardFrame(
        label: 'PHÒNG KHÁM THÚ Y',
        title: 'Tìm phòng khám',
        detail: null,
        actionLabel: 'Mở bản đồ',
        actionIcon: Icons.map_outlined,
        onAction: () => context.go('/vets/map'),
        onTap: () => context.go('/vets/map'),
      );
    }

    final hasPhone = vet.phone.trim().isNotEmpty;
    return _ClinicCardFrame(
      label: 'PHÒNG KHÁM GỢI Ý',
      title: vet.name,
      detail: homeClinicRatingText(vet),
      actionLabel: hasPhone ? 'Gọi ngay' : 'Xem chi tiết',
      actionIcon: hasPhone ? Icons.call_rounded : Icons.chevron_right_rounded,
      onAction: hasPhone
          ? () => launchVetCall(context, vet.phone)
          : () => context.push('/vets/${vet.id}'),
      onTap: () => context.push('/vets/${vet.id}'),
    );
  }
}

class _ClinicCardFrame extends StatelessWidget {
  const _ClinicCardFrame({
    required this.label,
    required this.title,
    required this.detail,
    required this.actionLabel,
    required this.actionIcon,
    required this.onAction,
    required this.onTap,
  });

  final String label;
  final String title;
  final String? detail;
  final String actionLabel;
  final IconData actionIcon;
  final VoidCallback onAction;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final expanded = _usesExpandedText(context);
    final action = PawMateButton(
      key: const Key('home-find-vet-shortcut'),
      label: actionLabel,
      onPressed: onAction,
      leadingIcon: actionIcon,
      fullWidth: expanded,
      compact: true,
    );

    return Material(
      color: AppColors.surface,
      elevation: 1,
      shadowColor: AppColors.shadow,
      borderRadius: BorderRadius.circular(_homeCardRadius),
      child: Semantics(
        button: true,
        child: InkWell(
          key: const Key('home-nearby-vet-card'),
          onTap: onTap,
          borderRadius: BorderRadius.circular(_homeCardRadius),
          child: Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(_homeCardRadius),
              border: Border.all(
                color: AppColors.border.withValues(alpha: 0.45),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  maxLines: expanded ? null : 1,
                  overflow: expanded ? null : TextOverflow.ellipsis,
                  style: theme.textTheme.labelSmall?.copyWith(
                    color: AppColors.careGreen.withValues(alpha: 0.8),
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  title,
                  maxLines: expanded ? null : 1,
                  overflow: expanded ? null : TextOverflow.ellipsis,
                  style: theme.textTheme.titleMedium?.copyWith(
                    color: AppColors.careGreen,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                if (detail != null) ...[
                  const SizedBox(height: 2),
                  Text(
                    detail!,
                    maxLines: expanded ? null : 1,
                    overflow: expanded ? null : TextOverflow.ellipsis,
                    style: theme.textTheme.labelMedium?.copyWith(
                      color: AppColors.warning,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
                const SizedBox(height: 8),
                if (expanded) ...[
                  const _HomeClinicImage(height: _clinicImageExpandedHeight),
                  const SizedBox(height: AppSpacing.s8),
                  action,
                ] else
                  SizedBox(
                    height: _clinicImageCompactHeight,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        const _HomeClinicImage(
                          height: _clinicImageCompactHeight,
                          iconAlignment: _clinicIconCompactAlignment,
                        ),
                        Positioned(left: 8, bottom: 8, child: action),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Placeholder for a clinic without a photo. A stock photo here would read as
/// a photo of the clinic named on the card.
class _HomeClinicImage extends StatelessWidget {
  const _HomeClinicImage({
    required this.height,
    this.iconAlignment = Alignment.center,
  });

  final double height;
  final Alignment iconAlignment;

  @override
  Widget build(BuildContext context) {
    return ExcludeSemantics(
      child: Container(
        key: const Key('home-nearby-vet-image'),
        height: height,
        width: double.infinity,
        alignment: iconAlignment,
        decoration: BoxDecoration(
          color: AppColors.mint,
          borderRadius: BorderRadius.circular(_homeImageRadius),
        ),
        child: const Icon(
          Icons.local_hospital_outlined,
          color: AppColors.deepGreen,
          size: 28,
        ),
      ),
    );
  }
}
