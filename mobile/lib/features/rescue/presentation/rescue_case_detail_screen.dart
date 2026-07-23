import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_adaptive.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../../../core/widgets/pawmate_card.dart';
import '../../../core/widgets/pawmate_fixed_cta_bar.dart';
import '../../../core/widgets/pawmate_page_scaffold.dart';
import '../../../core/widgets/pawmate_skeleton.dart';
import '../../../core/widgets/pawmate_state_view.dart';
import '../../../core/widgets/pawmate_top_bar.dart';
import '../application/rescue_case_detail_provider.dart';
import '../data/rescue_api.dart';
import '../domain/rescue_case_models.dart';

class RescueCaseDetailScreen extends ConsumerWidget {
  const RescueCaseDetailScreen({super.key, required this.caseId});

  final String caseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(rescueCaseDetailProvider(caseId));
    final loadedDetail = detail.asData?.value;
    return PawMatePageScaffold(
      key: const Key('rescue-case-detail-screen'),
      backgroundColor: AppColors.background,
      topBar: PawMateTopBar(
        title: 'Chi tiết tin báo',
        showBackButton: true,
        centerTitle: true,
        onBack: () => _goBack(context),
        actions: [
          IconButton(
            key: const Key('rescue-detail-share'),
            tooltip: 'Chia sẻ tin báo',
            onPressed: loadedDetail == null
                ? null
                : () => _share(context, loadedDetail),
            icon: const Icon(Icons.share_outlined),
          ),
        ],
      ),
      fixedCtaBar: loadedDetail?.viewerPermissions.canComment == true
          ? PawMateFixedCtaBar(
              key: const Key('rescue-detail-comment-bar'),
              primaryAction: PawMateAction(
                label: 'Bình luận',
                icon: Icons.chat_bubble_outline_rounded,
                semanticLabel: 'Bình luận về tin báo này',
                onPressed: () => context.push('/rescue/$caseId/comment'),
              ),
            )
          : null,
      body: detail.when(
        skipLoadingOnRefresh: true,
        data: (value) => _DetailContent(
          detail: value,
          onOpenMap: () => context.push('/rescue/map'),
          onUpdateStatus: value.viewerPermissions.canUpdateStatus
              ? () => context.push('/rescue/$caseId/status')
              : null,
          onReport: () => _showReportHelp(context),
        ),
        loading: () => const _DetailLoading(),
        error: (error, _) => _DetailError(
          unavailable: _isUnavailable(error),
          message: _errorMessage(error),
          onRetry: () => ref.invalidate(rescueCaseDetailProvider(caseId)),
          onBack: () => _goBack(context),
        ),
      ),
    );
  }

  static void _goBack(BuildContext context) {
    if (context.canPop()) {
      context.pop();
    } else {
      context.go('/rescue');
    }
  }

  static bool _isUnavailable(Object error) {
    return error is RescueApiException &&
        (error.statusCode == 404 || error.code == 'RESCUE_CASE_NOT_FOUND');
  }

  static String _errorMessage(Object error) {
    if (error is RescueApiException) return error.message;
    return 'Không tải được chi tiết tin báo. Vui lòng thử lại.';
  }

  static Future<void> _share(
    BuildContext context,
    RescueCaseDetail detail,
  ) async {
    final text =
        'PawMate · ${detail.petName} · ${detail.status.label}\n'
        '${detail.publicLocation.areaLabel}\n'
        'pawmate://rescue/${detail.caseId}';
    await Clipboard.setData(ClipboardData(text: text));
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Đã sao chép liên kết tin báo.')),
    );
  }

  static Future<void> _showReportHelp(BuildContext context) async {
    await showPawMateAdaptiveDialog<void>(
      context: context,
      title: 'Báo cáo tin không phù hợp',
      message:
          'Tính năng gửi báo cáo sẽ mở ở bước kiểm duyệt tiếp theo. Nếu có nguy hiểm khẩn cấp, hãy liên hệ cơ quan địa phương.',
      actions: const [
        PawMateAdaptiveAction<void>(label: 'Đã hiểu', isDefaultAction: true),
      ],
    );
  }
}

class _DetailContent extends StatelessWidget {
  const _DetailContent({
    required this.detail,
    required this.onOpenMap,
    required this.onUpdateStatus,
    required this.onReport,
  });

  final RescueCaseDetail detail;
  final VoidCallback onOpenMap;
  final VoidCallback? onUpdateStatus;
  final VoidCallback onReport;

  @override
  Widget build(BuildContext context) {
    return ListView(
      key: const Key('rescue-detail-content'),
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.s16,
        AppSpacing.s8,
        AppSpacing.s16,
        AppSpacing.s32,
      ),
      children: [
        _Hero(detail: detail),
        const SizedBox(height: AppSpacing.s16),
        _PetInformation(detail: detail),
        const SizedBox(height: AppSpacing.s12),
        _LocationCard(detail: detail, onTap: onOpenMap),
        const SizedBox(height: AppSpacing.s12),
        _PrivacyCard(
          canViewPrivateContact: detail.viewerPermissions.canViewPrivateContact,
        ),
        const SizedBox(height: AppSpacing.s12),
        _CommunityCard(commentCount: detail.commentCount),
        if (onUpdateStatus != null) ...[
          const SizedBox(height: AppSpacing.s12),
          PawMateCard(
            key: const Key('rescue-detail-owner-actions'),
            backgroundColor: AppColors.surfaceContainer,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Dành cho chủ tin', style: AppTextStyles.h4()),
                const SizedBox(height: AppSpacing.s4),
                Text(
                  'Cập nhật ngay khi đã tìm thấy bé để cộng đồng biết tin.',
                  style: AppTextStyles.bodyCompact(),
                ),
                const SizedBox(height: AppSpacing.s12),
                PawMateButton(
                  key: const Key('rescue-detail-update-status'),
                  label: 'Cập nhật trạng thái',
                  onPressed: onUpdateStatus,
                  variant: PawMateButtonVariant.secondary,
                  leadingIcon: Icons.task_alt_outlined,
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: AppSpacing.s12),
        PawMateButton(
          key: const Key('rescue-detail-report'),
          label: 'Báo cáo tin',
          onPressed: onReport,
          variant: PawMateButtonVariant.ghost,
          leadingIcon: Icons.flag_outlined,
        ),
      ],
    );
  }
}

class _Hero extends StatelessWidget {
  const _Hero({required this.detail});

  final RescueCaseDetail detail;

  @override
  Widget build(BuildContext context) {
    final image = detail.primaryImage;
    final placeholder = ColoredBox(
      color: AppColors.surfaceContainer,
      child: Center(
        child: Icon(
          detail.species == RescueSpecies.cat ? Icons.pets : Icons.pets_rounded,
          size: 64,
          color: AppColors.primary700,
        ),
      ),
    );
    return Semantics(
      container: true,
      label:
          '${detail.petName}, ${detail.status.label}, ${detail.publicLocation.areaLabel}',
      child: PawMateCard(
        padding: EdgeInsets.zero,
        variant: PawMateCardVariant.raised,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              height: 216,
              child: image == null
                  ? placeholder
                  : Image.network(
                      image.publicUrl.toString(),
                      fit: BoxFit.cover,
                      semanticLabel: 'Ảnh ${detail.petName}',
                      errorBuilder: (_, _, _) => placeholder,
                    ),
            ),
            Padding(
              padding: const EdgeInsets.all(AppSpacing.s16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: AppSpacing.s8,
                    runSpacing: AppSpacing.s8,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      _StatusChip(status: detail.status),
                      Text(
                        _formatDateTime(detail.lostAt),
                        style: AppTextStyles.caption(),
                      ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.s8),
                  Text(detail.petName, style: AppTextStyles.h2()),
                  const SizedBox(height: AppSpacing.s4),
                  Text(
                    '${detail.species.label} · ${detail.publicLocation.areaLabel}',
                    style: AppTextStyles.bodyCompact(),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PetInformation extends StatelessWidget {
  const _PetInformation({required this.detail});

  final RescueCaseDetail detail;

  @override
  Widget build(BuildContext context) {
    final metadata = <String>[
      detail.species.label,
      if (detail.breedOrColor case final String value) value,
      if (detail.ageLabel case final String value) value,
    ];
    return PawMateCard(
      key: const Key('rescue-detail-pet-information'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Đặc điểm nhận dạng', style: AppTextStyles.h4()),
          const SizedBox(height: AppSpacing.s8),
          Text(metadata.join(' · '), style: AppTextStyles.captionStrong()),
          const SizedBox(height: AppSpacing.s12),
          Text(detail.identifyingFeatures, style: AppTextStyles.body()),
          if (detail.behaviorHint case final String hint) ...[
            const SizedBox(height: AppSpacing.s16),
            Text('Tính cách và lưu ý', style: AppTextStyles.label()),
            const SizedBox(height: AppSpacing.s4),
            Text(hint, style: AppTextStyles.bodyCompact()),
          ],
        ],
      ),
    );
  }
}

class _LocationCard extends StatelessWidget {
  const _LocationCard({required this.detail, required this.onTap});

  final RescueCaseDetail detail;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return PawMateCard(
      key: const Key('rescue-detail-location'),
      onTap: onTap,
      semanticLabel:
          'Xem khu vực ước tính ${detail.publicLocation.areaLabel} trên bản đồ',
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.location_on_outlined, color: AppColors.primary700),
          const SizedBox(width: AppSpacing.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Khu vực nhìn thấy lần cuối', style: AppTextStyles.h4()),
                const SizedBox(height: AppSpacing.s4),
                Text(
                  detail.publicLocation.areaLabel,
                  style: AppTextStyles.bodyStrong(),
                ),
                const SizedBox(height: AppSpacing.s4),
                Text(
                  'Vị trí đã được làm mờ trong bán kính khoảng ${detail.publicLocation.privacyRadiusMeters} m.',
                  style: AppTextStyles.caption(),
                ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.s8),
          const Icon(Icons.chevron_right_rounded, color: AppColors.primary700),
        ],
      ),
    );
  }
}

class _PrivacyCard extends StatelessWidget {
  const _PrivacyCard({required this.canViewPrivateContact});

  final bool canViewPrivateContact;

  @override
  Widget build(BuildContext context) {
    final colors = PawMateStatusColors.of(context);
    return PawMateCard(
      key: const Key('rescue-detail-privacy'),
      backgroundColor: colors.infoContainer,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.privacy_tip_outlined, color: colors.info),
          const SizedBox(width: AppSpacing.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Liên hệ an toàn', style: AppTextStyles.bodyStrong()),
                const SizedBox(height: AppSpacing.s4),
                Text(
                  canViewPrivateContact
                      ? 'Thông tin riêng tư chỉ mở trong luồng liên hệ được xác thực; màn công khai này không hiển thị số điện thoại hay địa chỉ chính xác.'
                      : 'Trao đổi trong PawMate. Số điện thoại, địa chỉ và vị trí chính xác không được hiển thị công khai.',
                  style: AppTextStyles.bodyCompact(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _CommunityCard extends StatelessWidget {
  const _CommunityCard({required this.commentCount});

  final int commentCount;

  @override
  Widget build(BuildContext context) {
    return PawMateCard(
      key: const Key('rescue-detail-community'),
      child: Row(
        children: [
          const Icon(
            Icons.forum_outlined,
            color: AppColors.primary700,
            size: 28,
          ),
          const SizedBox(width: AppSpacing.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Cộng đồng đang hỗ trợ', style: AppTextStyles.h4()),
                const SizedBox(height: AppSpacing.s4),
                Text(
                  commentCount == 0
                      ? 'Chưa có bình luận.'
                      : '$commentCount bình luận đã được chia sẻ.',
                  style: AppTextStyles.bodyCompact(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.status});

  final RescueCaseStatus status;

  @override
  Widget build(BuildContext context) {
    final found = status == RescueCaseStatus.found;
    final colors = PawMateStatusColors.of(context);
    return IntrinsicWidth(
      child: Container(
        constraints: const BoxConstraints(minWidth: 88, minHeight: 32),
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s12),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: found ? colors.successContainer : colors.warningContainer,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          border: Border.all(color: found ? colors.success : colors.warning),
        ),
        child: Text(
          status.label,
          style: AppTextStyles.captionStrong(
            color: found ? colors.success : colors.warning,
          ),
        ),
      ),
    );
  }
}

class _DetailLoading extends StatelessWidget {
  const _DetailLoading();

  @override
  Widget build(BuildContext context) {
    return const SingleChildScrollView(
      padding: EdgeInsets.all(AppSpacing.s16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          PawMateSkeleton(
            width: double.infinity,
            height: 316,
            borderRadius: AppRadius.md,
          ),
          SizedBox(height: AppSpacing.s16),
          PawMateSkeleton(
            width: double.infinity,
            height: 160,
            borderRadius: AppRadius.md,
          ),
          SizedBox(height: AppSpacing.s12),
          PawMateSkeleton(
            width: double.infinity,
            height: 112,
            borderRadius: AppRadius.md,
          ),
        ],
      ),
    );
  }
}

class _DetailError extends StatelessWidget {
  const _DetailError({
    required this.unavailable,
    required this.message,
    required this.onRetry,
    required this.onBack,
  });

  final bool unavailable;
  final String message;
  final VoidCallback onRetry;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    return PawMateStateView(
      key: Key(
        unavailable ? 'rescue-detail-unavailable' : 'rescue-detail-error',
      ),
      type: unavailable ? PawMateStateType.empty : PawMateStateType.error,
      icon: unavailable ? Icons.search_off_outlined : Icons.cloud_off_outlined,
      title: unavailable
          ? 'Tin báo không còn khả dụng'
          : 'Chưa tải được tin báo',
      message: unavailable
          ? 'Tin có thể đã được gỡ hoặc không còn được chia sẻ. $message'
          : message,
      primaryActionLabel: 'Thử lại',
      onPrimaryAction: onRetry,
      secondaryActionLabel: 'Quay lại',
      onSecondaryAction: onBack,
    );
  }
}

String _formatDateTime(DateTime value) {
  final local = value.toLocal();
  String two(int part) => part.toString().padLeft(2, '0');
  return '${two(local.hour)}:${two(local.minute)} · '
      '${two(local.day)}/${two(local.month)}/${local.year}';
}
