import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_fixed_cta_bar.dart';
import '../../../core/widgets/pawmate_page_scaffold.dart';
import '../../../core/widgets/pawmate_state_view.dart';
import '../../../core/widgets/pawmate_top_bar.dart';
import '../application/rescue_case_detail_provider.dart';
import '../application/rescue_comment_provider.dart';
import '../application/rescue_home_provider.dart';
import '../application/rescue_map_provider.dart';
import '../application/rescue_status_provider.dart';
import '../domain/rescue_case_models.dart';

class RescueStatusScreen extends ConsumerWidget {
  const RescueStatusScreen({super.key, required this.caseId});

  final String caseId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(rescueCaseDetailProvider(caseId));
    final status = ref.watch(rescueStatusProvider(caseId));
    final notifier = ref.read(rescueStatusProvider(caseId).notifier);

    return PawMatePageScaffold(
      key: const Key('rescue-status-screen'),
      backgroundColor: AppColors.background,
      topBar: PawMateTopBar(
        title: 'Cập nhật trạng thái',
        subtitle: 'Chỉ chủ bài viết mới thao tác được',
        showBackButton: true,
        onBack: () => _goBack(context),
        centerTitle: true,
      ),
      body: detail.when(
        loading: () => const PawMateStateView(
          key: Key('rescue-status-loading'),
          type: PawMateStateType.empty,
          title: 'Đang tải ca cứu hộ',
          message: 'Đang kiểm tra quyền và trạng thái…',
          icon: Icons.hourglass_top_rounded,
        ),
        error: (error, _) => PawMateStateView(
          key: const Key('rescue-status-load-error'),
          type: PawMateStateType.error,
          title: 'Chưa tải được ca cứu hộ',
          message: 'Vui lòng kiểm tra kết nối rồi thử lại.',
          primaryActionLabel: 'Thử tải lại',
          onPrimaryAction: () =>
              ref.invalidate(rescueCaseDetailProvider(caseId)),
        ),
        data: (value) {
          final updated = status.updatedDetail;
          if (status.submitState == RescueStatusSubmitState.success &&
              updated != null) {
            return _StatusSuccess(
              detail: updated,
              onOpenCase: () =>
                  context.go('/rescue/${Uri.encodeComponent(updated.caseId)}'),
              onOpenList: () => context.go('/rescue'),
            );
          }
          if (!value.viewerPermissions.canUpdateStatus) {
            return _OwnerOnlyState(
              alreadyFound: value.status == RescueCaseStatus.found,
              onOpenCase: () =>
                  context.go('/rescue/${Uri.encodeComponent(value.caseId)}'),
            );
          }
          return _StatusForm(
            detail: value,
            state: status,
            onConfirmedChanged: notifier.setConfirmedSafe,
            onRefresh: () {
              notifier.prepareForRefresh();
              ref.invalidate(rescueCaseDetailProvider(caseId));
            },
            onSubmit: () async {
              final updated = await notifier.submit(value);
              if (updated == null || !context.mounted) return;
              _synchronize(ref, updated);
            },
          );
        },
      ),
    );
  }

  void _synchronize(WidgetRef ref, RescueCaseDetail detail) {
    ref.read(rescueHomeProvider.notifier).applyStatusUpdate(detail);
    ref.read(rescueMapProvider.notifier).applyStatusUpdate(detail);
    ref.read(rescueCommentProvider(caseId).notifier).markClosed();
    ref.invalidate(rescueCaseDetailProvider(caseId));
  }

  void _goBack(BuildContext context) {
    if (context.canPop()) {
      context.pop();
    } else {
      context.go('/rescue/${Uri.encodeComponent(caseId)}');
    }
  }
}

class _StatusForm extends StatelessWidget {
  const _StatusForm({
    required this.detail,
    required this.state,
    required this.onConfirmedChanged,
    required this.onRefresh,
    required this.onSubmit,
  });

  final RescueCaseDetail detail;
  final RescueStatusState state;
  final ValueChanged<bool> onConfirmedChanged;
  final VoidCallback onRefresh;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Expanded(
          child: SingleChildScrollView(
            key: const Key('rescue-status-scroll'),
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.s16,
              AppSpacing.s8,
              AppSpacing.s16,
              AppSpacing.s24,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _PetSummary(detail: detail),
                const SizedBox(height: AppSpacing.s16),
                const _OwnerNotice(),
                const SizedBox(height: AppSpacing.s16),
                _StatusTransition(detail: detail),
                const SizedBox(height: AppSpacing.s24),
                const Text(
                  'Thông tin thay đổi',
                  style: TextStyle(
                    fontSize: 18,
                    height: 1.35,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: AppSpacing.s8),
                const _ConsequenceRow(
                  index: 1,
                  text: 'Bài đăng được lưu lại trong lịch sử của bạn.',
                ),
                const _ConsequenceRow(
                  index: 2,
                  text:
                      'Danh sách, bản đồ và chi tiết sẽ chuyển sang “Đã thấy”.',
                ),
                const _ConsequenceRow(
                  index: 3,
                  text:
                      'Bình luận cũ vẫn xem được, nhưng không nhận manh mối mới.',
                ),
                const SizedBox(height: AppSpacing.s12),
                Semantics(
                  checked: state.confirmedSafe,
                  label: 'Xác nhận ${detail.petName} đã về an toàn',
                  child: CheckboxListTile(
                    key: const Key('rescue-status-confirm-safe'),
                    value: state.confirmedSafe,
                    onChanged: state.isSubmitting || state.needsRefresh
                        ? null
                        : (value) => onConfirmedChanged(value ?? false),
                    title: Text(
                      'Tôi xác nhận ${detail.petName} đã về an toàn',
                      style: AppTextStyles.bodyStrong(),
                    ),
                    controlAffinity: ListTileControlAffinity.leading,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: AppSpacing.s8,
                    ),
                    tileColor: AppColors.surfaceContainer,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(AppRadius.md),
                    ),
                  ),
                ),
                if (state.errorMessage != null) ...[
                  const SizedBox(height: AppSpacing.s12),
                  _StatusError(
                    message: state.errorMessage!,
                    needsRefresh: state.needsRefresh,
                    onRefresh: onRefresh,
                  ),
                ],
              ],
            ),
          ),
        ),
        PawMateFixedCtaBar(
          primaryAction: PawMateAction(
            label: 'Lưu trạng thái',
            icon: Icons.save_outlined,
            onPressed: state.canSubmit ? onSubmit : null,
            isLoading: state.isSubmitting,
          ),
        ),
      ],
    );
  }
}

class _PetSummary extends StatelessWidget {
  const _PetSummary({required this.detail});

  final RescueCaseDetail detail;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label:
          '${detail.petName}, ${detail.species.label}, ${detail.status.label}, khu vực ước tính ${detail.publicLocation.areaLabel}',
      child: ExcludeSemantics(
        child: Container(
          key: const Key('rescue-status-pet-summary'),
          padding: const EdgeInsets.all(AppSpacing.s16),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(color: AppColors.border),
            boxShadow: AppShadows.soft,
          ),
          child: Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: AppColors.mint,
                  borderRadius: BorderRadius.circular(AppRadius.md),
                ),
                child: const Icon(
                  Icons.pets,
                  color: AppColors.deepGreen,
                  size: 32,
                ),
              ),
              const SizedBox(width: AppSpacing.s12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(detail.petName, style: AppTextStyles.h4()),
                    Text(
                      '${detail.breedOrColor ?? detail.species.label} • ${detail.publicLocation.areaLabel}',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.body(color: AppColors.textSecondary),
                    ),
                  ],
                ),
              ),
              _StatusPill(status: detail.status),
            ],
          ),
        ),
      ),
    );
  }
}

class _OwnerNotice extends StatelessWidget {
  const _OwnerNotice();

  @override
  Widget build(BuildContext context) => Row(
    mainAxisAlignment: MainAxisAlignment.center,
    children: [
      const Icon(Icons.visibility_outlined, size: 18, color: AppColors.brown),
      const SizedBox(width: AppSpacing.s8),
      Flexible(
        child: Text(
          'Chỉ chủ bài viết mới thấy thao tác này',
          textAlign: TextAlign.center,
          style: AppTextStyles.caption(color: AppColors.brown),
        ),
      ),
    ],
  );
}

class _StatusTransition extends StatelessWidget {
  const _StatusTransition({required this.detail});

  final RescueCaseDetail detail;

  @override
  Widget build(BuildContext context) => Container(
    key: const Key('rescue-status-transition'),
    padding: const EdgeInsets.all(AppSpacing.s24),
    decoration: BoxDecoration(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      border: Border.all(color: AppColors.border),
    ),
    child: Column(
      children: [
        Row(
          children: [
            const Expanded(
              child: _TransitionState(
                icon: Icons.question_mark_rounded,
                label: 'Chưa thấy',
                color: AppColors.brown,
                background: AppColors.errorSoft,
              ),
            ),
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: AppSpacing.s12),
              child: Icon(
                Icons.arrow_forward_rounded,
                color: AppColors.borderStrong,
              ),
            ),
            Expanded(
              child: _TransitionState(
                icon: Icons.check_rounded,
                label: 'Đã thấy',
                color: AppColors.deepGreen,
                background: AppColors.lightBeige,
                emphasized: detail.status == RescueCaseStatus.found,
              ),
            ),
          ],
        ),
        const SizedBox(height: AppSpacing.s16),
        Text(
          'Bạn đã tìm thấy ${detail.petName}? Chúc mừng gia đình mình nhé!',
          textAlign: TextAlign.center,
          style: AppTextStyles.bodyStrong(color: AppColors.brown),
        ),
      ],
    ),
  );
}

class _TransitionState extends StatelessWidget {
  const _TransitionState({
    required this.icon,
    required this.label,
    required this.color,
    required this.background,
    this.emphasized = false,
  });

  final IconData icon;
  final String label;
  final Color color;
  final Color background;
  final bool emphasized;

  @override
  Widget build(BuildContext context) => Column(
    children: [
      Container(
        width: 64,
        height: 64,
        decoration: BoxDecoration(
          color: background,
          shape: BoxShape.circle,
          border: emphasized ? Border.all(color: color, width: 2) : null,
        ),
        child: Icon(icon, color: color, size: 32),
      ),
      const SizedBox(height: AppSpacing.s8),
      Text(label, style: AppTextStyles.bodyStrong(color: color)),
    ],
  );
}

class _ConsequenceRow extends StatelessWidget {
  const _ConsequenceRow({required this.index, required this.text});

  final int index;
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: AppSpacing.s8),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        CircleAvatar(
          radius: 14,
          backgroundColor: AppColors.surfaceVariant,
          foregroundColor: AppColors.brown,
          child: Text('$index', style: AppTextStyles.captionStrong()),
        ),
        const SizedBox(width: AppSpacing.s12),
        Expanded(child: Text(text, style: AppTextStyles.body())),
      ],
    ),
  );
}

class _StatusError extends StatelessWidget {
  const _StatusError({
    required this.message,
    required this.needsRefresh,
    required this.onRefresh,
  });

  final String message;
  final bool needsRefresh;
  final VoidCallback onRefresh;

  @override
  Widget build(BuildContext context) => Container(
    key: const Key('rescue-status-error'),
    padding: const EdgeInsets.all(AppSpacing.s12),
    decoration: BoxDecoration(
      color: AppColors.errorSoft,
      borderRadius: BorderRadius.circular(AppRadius.md),
    ),
    child: Row(
      children: [
        const Icon(Icons.error_outline, color: AppColors.error),
        const SizedBox(width: AppSpacing.s8),
        Expanded(
          child: Text(
            message,
            style: AppTextStyles.caption(color: AppColors.error),
          ),
        ),
        if (needsRefresh)
          TextButton(onPressed: onRefresh, child: const Text('Tải lại')),
      ],
    ),
  );
}

class _OwnerOnlyState extends StatelessWidget {
  const _OwnerOnlyState({required this.alreadyFound, required this.onOpenCase});

  final bool alreadyFound;
  final VoidCallback onOpenCase;

  @override
  Widget build(BuildContext context) => PawMateStateView(
    key: const Key('rescue-status-owner-only'),
    type: alreadyFound ? PawMateStateType.success : PawMateStateType.empty,
    icon: alreadyFound ? Icons.check_circle_outline : Icons.lock_outline,
    title: alreadyFound
        ? 'Ca cứu hộ đã ở trạng thái Đã thấy'
        : 'Chỉ dành cho chủ bài viết',
    message: alreadyFound
        ? 'Không có luồng mở lại. Bạn vẫn có thể xem lịch sử và bình luận cũ.'
        : 'Quyền cập nhật trạng thái được kiểm tra lại trên máy chủ.',
    primaryActionLabel: 'Về bài đăng',
    onPrimaryAction: onOpenCase,
  );
}

class _StatusSuccess extends StatelessWidget {
  const _StatusSuccess({
    required this.detail,
    required this.onOpenCase,
    required this.onOpenList,
  });

  final RescueCaseDetail detail;
  final VoidCallback onOpenCase;
  final VoidCallback onOpenList;

  @override
  Widget build(BuildContext context) => PawMateStateView(
    key: const Key('rescue-status-success'),
    type: PawMateStateType.success,
    icon: Icons.check_circle_outline,
    title: 'Đã cập nhật thành “Đã thấy”',
    message:
        '${detail.petName} đã được đồng bộ trên danh sách, bản đồ và bài đăng.',
    primaryActionLabel: 'Về bài đăng',
    onPrimaryAction: onOpenCase,
    secondaryActionLabel: 'Xem danh sách',
    onSecondaryAction: onOpenList,
  );
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.status});

  final RescueCaseStatus status;

  @override
  Widget build(BuildContext context) {
    final found = status == RescueCaseStatus.found;
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.s8,
        vertical: AppSpacing.s8,
      ),
      decoration: BoxDecoration(
        color: found ? AppColors.lightBeige : AppColors.errorSoft,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        status.label.toUpperCase(),
        style: AppTextStyles.micro(
          color: found ? AppColors.deepGreen : AppColors.brown,
        ),
      ),
    );
  }
}
