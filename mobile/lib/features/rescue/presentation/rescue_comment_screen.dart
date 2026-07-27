import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/media/image_picker_service.dart';
import '../../../core/widgets/pawmate_page_scaffold.dart';
import '../../../core/widgets/pawmate_top_bar.dart';
import '../application/rescue_case_detail_provider.dart';
import '../application/rescue_comment_provider.dart';
import '../domain/rescue_comment_models.dart';

typedef RescueCommentMediaBuilder =
    Widget Function(BuildContext context, RescueCommentMedia media);

final rescueCommentMediaBuilderProvider = Provider<RescueCommentMediaBuilder>(
  (ref) => _defaultCommentMedia,
);

class RescueCommentScreen extends ConsumerStatefulWidget {
  const RescueCommentScreen({
    super.key,
    required this.caseId,
    this.discussionMode = false,
  });

  final String caseId;
  final bool discussionMode;

  @override
  ConsumerState<RescueCommentScreen> createState() =>
      _RescueCommentScreenState();
}

class _RescueCommentScreenState extends ConsumerState<RescueCommentScreen> {
  late final TextEditingController _controller;
  late final FocusNode _focusNode;

  @override
  void initState() {
    super.initState();
    final draft = ref.read(rescueCommentProvider(widget.caseId)).draftText;
    _controller = TextEditingController(text: draft)..addListener(_syncDraft);
    _focusNode = FocusNode();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        ref.read(rescueCommentProvider(widget.caseId).notifier).load();
      }
    });
  }

  @override
  void didUpdateWidget(covariant RescueCommentScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.caseId != widget.caseId) {
      _controller.text = ref
          .read(rescueCommentProvider(widget.caseId))
          .draftText;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          ref.read(rescueCommentProvider(widget.caseId).notifier).load();
        }
      });
    }
  }

  @override
  void dispose() {
    _controller
      ..removeListener(_syncDraft)
      ..dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _syncDraft() {
    ref
        .read(rescueCommentProvider(widget.caseId).notifier)
        .setDraftText(_controller.text);
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(rescueCommentProvider(widget.caseId));
    final notifier = ref.read(rescueCommentProvider(widget.caseId).notifier);
    final caseDetail = ref.watch(rescueCaseDetailProvider(widget.caseId));
    final petName = caseDetail.asData?.value.petName;

    return PawMatePageScaffold(
      key: const Key('rescue-comment-screen'),
      backgroundColor: AppColors.background,
      topBar: PawMateTopBar(
        title: widget.discussionMode ? 'Trao đổi ca cứu hộ' : 'Bình luận',
        subtitle: petName == null
            ? widget.discussionMode
                  ? 'Thảo luận công khai, an toàn'
                  : 'Chia sẻ thông tin an toàn'
            : widget.discussionMode
            ? '$petName • thảo luận công khai, an toàn'
            : '$petName • chia sẻ thông tin an toàn',
        showBackButton: true,
        onBack: () => _goBack(context),
        actions: widget.discussionMode
            ? const []
            : [
                IconButton(
                  key: const Key('rescue-comment-open-discussion'),
                  tooltip: 'Mở trao đổi theo luồng',
                  onPressed: () => context.push(
                    '/rescue/${Uri.encodeComponent(widget.caseId)}/discussion',
                  ),
                  icon: const Icon(Icons.forum_outlined),
                ),
              ],
      ),
      body: Column(
        children: [
          const Padding(
            padding: EdgeInsets.fromLTRB(
              AppSpacing.s16,
              AppSpacing.s8,
              AppSpacing.s16,
              0,
            ),
            child: _PrivacyWarning(),
          ),
          if (state.commentsClosed)
            const Padding(
              padding: EdgeInsets.fromLTRB(
                AppSpacing.s16,
                AppSpacing.s8,
                AppSpacing.s16,
                0,
              ),
              child: _ClosedWarning(),
            ),
          if (state.errorMessage != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.s16,
                AppSpacing.s8,
                AppSpacing.s16,
                0,
              ),
              child: _CommentError(
                message: state.errorMessage!,
                retryLabel: state.pendingSendKey != null
                    ? 'Gửi lại'
                    : 'Thử tải lại',
                onRetry: state.commentsClosed
                    ? null
                    : state.pendingSendKey != null
                    ? notifier.send
                    : () => notifier.load(force: true),
              ),
            ),
          Expanded(
            child: _CommentList(
              state: state,
              onRefresh: () => notifier.load(force: true),
              mediaBuilder: ref.watch(rescueCommentMediaBuilderProvider),
              discussionMode: widget.discussionMode,
              onReply: (comment) {
                notifier.setReplyTarget(comment);
                _focusNode.requestFocus();
              },
            ),
          ),
          _CommentComposer(
            controller: _controller,
            focusNode: _focusNode,
            state: state,
            onPickMedia: () => _showMediaPicker(context, notifier),
            onRetryMedia: notifier.retryMedia,
            onRemoveMedia: notifier.removeMedia,
            onClearReply: notifier.clearReplyTarget,
            onSend: () async {
              if (await notifier.send() && mounted) {
                _controller.clear();
                _focusNode.requestFocus();
              }
            },
          ),
        ],
      ),
    );
  }

  Future<void> _showMediaPicker(
    BuildContext context,
    RescueCommentNotifier notifier,
  ) async {
    final selection = await showModalBottomSheet<_CommentMediaChoice>(
      context: context,
      backgroundColor: AppColors.surface,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              key: const Key('rescue-comment-pick-image'),
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Chọn ảnh'),
              subtitle: const Text('JPEG, PNG hoặc WebP • tối đa 10 MB'),
              onTap: () => Navigator.pop(context, _CommentMediaChoice.image),
            ),
            ListTile(
              key: const Key('rescue-comment-pick-video'),
              leading: const Icon(Icons.video_library_outlined),
              title: const Text('Chọn video'),
              subtitle: const Text('MP4 • tối đa 50 MB'),
              onTap: () => Navigator.pop(context, _CommentMediaChoice.video),
            ),
          ],
        ),
      ),
    );
    if (!context.mounted || selection == null) return;
    final picker = ref.read(imagePickerProvider);
    if (selection == _CommentMediaChoice.video) {
      await notifier.pickVideo(picker);
    } else {
      await notifier.pickImage(picker);
    }
  }

  void _goBack(BuildContext context) {
    if (context.canPop()) {
      context.pop();
    } else {
      context.go('/rescue/${Uri.encodeComponent(widget.caseId)}');
    }
  }
}

enum _CommentMediaChoice { image, video }

class _PrivacyWarning extends StatelessWidget {
  const _PrivacyWarning();

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      label:
          'Lưu ý riêng tư. Không chia sẻ số nhà, số điện thoại hoặc vị trí chính xác trong bình luận.',
      child: ExcludeSemantics(
        child: Container(
          key: const Key('rescue-comment-privacy-warning'),
          padding: const EdgeInsets.all(AppSpacing.s12),
          decoration: BoxDecoration(
            color: AppColors.surfaceContainer,
            borderRadius: BorderRadius.circular(AppRadius.md),
            border: Border.all(color: AppColors.border),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Icon(
                Icons.privacy_tip_outlined,
                color: AppColors.deepGreen,
                size: 20,
              ),
              const SizedBox(width: AppSpacing.s8),
              Expanded(
                child: Text(
                  'Không chia sẻ số nhà, số điện thoại hoặc vị trí chính xác. '
                  'Hãy dùng tin nhắn riêng nếu cần trao đổi bảo mật.',
                  style: AppTextStyles.caption(color: AppColors.textSecondary),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ClosedWarning extends StatelessWidget {
  const _ClosedWarning();

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      key: const Key('rescue-comment-closed-warning'),
      padding: const EdgeInsets.all(AppSpacing.s12),
      decoration: BoxDecoration(
        color: AppColors.warningSoft,
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        children: [
          const Icon(Icons.lock_outline, color: AppColors.brown),
          const SizedBox(width: AppSpacing.s8),
          Expanded(
            child: Text(
              'Ca cứu hộ đã đóng bình luận. Nội dung chưa gửi vẫn được giữ.',
              style: AppTextStyles.captionStrong(color: AppColors.brown),
            ),
          ),
        ],
      ),
    ),
  );
}

class _CommentError extends StatelessWidget {
  const _CommentError({
    required this.message,
    required this.retryLabel,
    required this.onRetry,
  });

  final String message;
  final String retryLabel;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      key: const Key('rescue-comment-error'),
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.s12,
        AppSpacing.s8,
        AppSpacing.s8,
        AppSpacing.s8,
      ),
      decoration: BoxDecoration(
        color: AppColors.errorSoft,
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline, color: AppColors.error, size: 20),
          const SizedBox(width: AppSpacing.s8),
          Expanded(
            child: Text(
              message,
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
              style: AppTextStyles.caption(color: AppColors.error),
            ),
          ),
          if (onRetry != null)
            TextButton(onPressed: onRetry, child: Text(retryLabel)),
        ],
      ),
    ),
  );
}

class _CommentList extends StatelessWidget {
  const _CommentList({
    required this.state,
    required this.onRefresh,
    required this.mediaBuilder,
    required this.discussionMode,
    required this.onReply,
  });

  final RescueCommentState state;
  final Future<void> Function() onRefresh;
  final RescueCommentMediaBuilder mediaBuilder;
  final bool discussionMode;
  final ValueChanged<RescueComment> onReply;

  @override
  Widget build(BuildContext context) {
    if (state.status == RescueCommentLoadStatus.loading &&
        state.comments.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (state.status == RescueCommentLoadStatus.error &&
        state.comments.isEmpty) {
      return _CommentEmpty(
        icon: Icons.cloud_off_outlined,
        title: 'Chưa tải được bình luận',
        message: 'Kéo xuống hoặc chọn Thử tải lại.',
      );
    }
    if (state.comments.isEmpty) {
      return const _CommentEmpty(
        icon: Icons.forum_outlined,
        title: 'Chưa có bình luận',
        message: 'Hãy chia sẻ manh mối đầu tiên, không kèm vị trí riêng tư.',
      );
    }
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView.separated(
        key: const Key('rescue-comment-list'),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        padding: const EdgeInsets.fromLTRB(
          AppSpacing.s16,
          AppSpacing.s16,
          AppSpacing.s16,
          AppSpacing.s24,
        ),
        itemCount: state.comments.length + (state.isStale ? 1 : 0),
        separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.s12),
        itemBuilder: (context, index) {
          if (state.isStale && index == 0) {
            return const _StaleNotice();
          }
          final comment = state.comments[index - (state.isStale ? 1 : 0)];
          final parent = comment.replyToCommentId == null
              ? null
              : state.comments
                    .where(
                      (candidate) =>
                          candidate.commentId == comment.replyToCommentId,
                    )
                    .firstOrNull;
          return _CommentCard(
            comment: comment,
            parent: parent,
            mediaBuilder: mediaBuilder,
            discussionMode: discussionMode,
            repliesEnabled: !state.commentsClosed,
            onReply: () => onReply(comment),
          );
        },
      ),
    );
  }
}

class _CommentEmpty extends StatelessWidget {
  const _CommentEmpty({
    required this.icon,
    required this.title,
    required this.message,
  });

  final IconData icon;
  final String title;
  final String message;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) => SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(AppSpacing.s24),
      child: ConstrainedBox(
        constraints: BoxConstraints(minHeight: constraints.maxHeight - 48),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 44, color: AppColors.deepGreen),
              const SizedBox(height: AppSpacing.s12),
              Text(
                title,
                textAlign: TextAlign.center,
                style: AppTextStyles.h4(),
              ),
              const SizedBox(height: AppSpacing.s4),
              Text(
                message,
                textAlign: TextAlign.center,
                style: AppTextStyles.body(color: AppColors.textSecondary),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _StaleNotice extends StatelessWidget {
  const _StaleNotice();

  @override
  Widget build(BuildContext context) => Container(
    key: const Key('rescue-comment-stale-notice'),
    padding: const EdgeInsets.all(AppSpacing.s8),
    decoration: BoxDecoration(
      color: AppColors.warningSoft,
      borderRadius: BorderRadius.circular(AppRadius.sm),
    ),
    child: Text(
      'Đang hiển thị bản cập nhật trước. Kéo xuống để thử lại.',
      style: AppTextStyles.caption(color: AppColors.brown),
    ),
  );
}

class _CommentCard extends StatelessWidget {
  const _CommentCard({
    required this.comment,
    required this.mediaBuilder,
    required this.discussionMode,
    required this.repliesEnabled,
    required this.onReply,
    this.parent,
  });

  final RescueComment comment;
  final RescueComment? parent;
  final RescueCommentMediaBuilder mediaBuilder;
  final bool discussionMode;
  final bool repliesEnabled;
  final VoidCallback onReply;

  @override
  Widget build(BuildContext context) {
    final hidden =
        comment.moderationState == RescueCommentModerationState.hidden;
    return Semantics(
      container: true,
      label: hidden
          ? 'Bình luận của ${comment.author.displayName} đã được ẩn'
          : '${comment.author.displayName}, ${_formatTime(comment.createdAt)}, ${comment.body}',
      child: Padding(
        padding: EdgeInsets.only(
          left: discussionMode && comment.replyToCommentId != null
              ? AppSpacing.s24
              : 0,
        ),
        child: Container(
          key: ValueKey('rescue-comment-${comment.commentId}'),
          padding: const EdgeInsets.all(AppSpacing.s16),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(
              color: comment.isOptimistic ? AppColors.mint : AppColors.border,
            ),
            boxShadow: AppShadows.soft,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (discussionMode && comment.replyToCommentId != null) ...[
                Row(
                  children: [
                    const Icon(
                      Icons.subdirectory_arrow_right_rounded,
                      size: 18,
                      color: AppColors.deepGreen,
                    ),
                    const SizedBox(width: AppSpacing.s4),
                    Expanded(
                      child: Text(
                        parent == null
                            ? 'Phản hồi một bình luận trước'
                            : 'Phản hồi ${parent!.author.displayName}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.captionStrong(
                          color: AppColors.deepGreen,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppSpacing.s8),
              ],
              Row(
                children: [
                  _CommentAvatar(author: comment.author),
                  const SizedBox(width: AppSpacing.s8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          comment.author.displayName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.cardTitle(),
                        ),
                        Text(
                          comment.isOptimistic
                              ? 'Đang gửi…'
                              : _formatTime(comment.createdAt),
                          style: AppTextStyles.caption(
                            color: AppColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  _ModerationBadge(comment: comment),
                ],
              ),
              const SizedBox(height: AppSpacing.s12),
              Text(
                hidden ? 'Nội dung này đã được ẩn.' : comment.body,
                style: AppTextStyles.body(
                  color: hidden ? AppColors.textMuted : AppColors.textPrimary,
                ),
              ),
              if (!hidden && comment.media.isNotEmpty) ...[
                const SizedBox(height: AppSpacing.s12),
                for (final media in comment.media) ...[
                  mediaBuilder(context, media),
                  const SizedBox(height: AppSpacing.s8),
                ],
              ],
              if (comment.isOptimistic && comment.optimisticMediaCount > 0) ...[
                const SizedBox(height: AppSpacing.s8),
                Text(
                  'Đang gửi ${comment.optimisticMediaCount} tệp đính kèm',
                  style: AppTextStyles.caption(color: AppColors.deepGreen),
                ),
              ],
              if (discussionMode &&
                  repliesEnabled &&
                  !hidden &&
                  !comment.isOptimistic) ...[
                const SizedBox(height: AppSpacing.s8),
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(
                    key: ValueKey('rescue-comment-reply-${comment.commentId}'),
                    onPressed: onReply,
                    icon: const Icon(Icons.reply_rounded, size: 18),
                    label: const Text('Phản hồi'),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _CommentAvatar extends StatelessWidget {
  const _CommentAvatar({required this.author});

  final RescueCommentAuthor author;

  @override
  Widget build(BuildContext context) {
    final initial = author.displayName.trim().isEmpty
        ? '?'
        : author.displayName.trim().characters.first.toUpperCase();
    return CircleAvatar(
      radius: 22,
      backgroundColor: AppColors.mint,
      foregroundColor: AppColors.deepGreen,
      child: Text(initial, style: AppTextStyles.h4(color: AppColors.deepGreen)),
    );
  }
}

class _ModerationBadge extends StatelessWidget {
  const _ModerationBadge({required this.comment});

  final RescueComment comment;

  @override
  Widget build(BuildContext context) {
    if (comment.moderationState == RescueCommentModerationState.visible &&
        !comment.isOptimistic) {
      return const SizedBox.shrink();
    }
    final label = comment.isOptimistic
        ? 'ĐANG GỬI'
        : comment.moderationState.label.toUpperCase();
    return Container(
      constraints: const BoxConstraints(minHeight: 28),
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s8),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: AppColors.surfaceContainer,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        label,
        style: AppTextStyles.micro(color: AppColors.deepGreen),
      ),
    );
  }
}

class _CommentComposer extends StatelessWidget {
  const _CommentComposer({
    required this.controller,
    required this.focusNode,
    required this.state,
    required this.onPickMedia,
    required this.onRetryMedia,
    required this.onRemoveMedia,
    required this.onClearReply,
    required this.onSend,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final RescueCommentState state;
  final VoidCallback onPickMedia;
  final ValueChanged<String> onRetryMedia;
  final ValueChanged<String> onRemoveMedia;
  final VoidCallback onClearReply;
  final VoidCallback onSend;

  @override
  Widget build(BuildContext context) {
    return Material(
      key: const Key('rescue-comment-composer'),
      color: AppColors.surface,
      elevation: AppElevation.floating,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.s12,
            AppSpacing.s8,
            AppSpacing.s12,
            AppSpacing.s8,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (state.replyToCommentId != null) ...[
                Container(
                  key: const Key('rescue-comment-reply-banner'),
                  padding: const EdgeInsets.fromLTRB(
                    AppSpacing.s12,
                    AppSpacing.s8,
                    AppSpacing.s4,
                    AppSpacing.s8,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceContainer,
                    borderRadius: BorderRadius.circular(AppRadius.md),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Row(
                    children: [
                      const Icon(
                        Icons.reply_rounded,
                        size: 18,
                        color: AppColors.deepGreen,
                      ),
                      const SizedBox(width: AppSpacing.s8),
                      Expanded(
                        child: Text(
                          'Đang phản hồi ${state.replyToDisplayName ?? 'bình luận'}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppTextStyles.captionStrong(
                            color: AppColors.deepGreen,
                          ),
                        ),
                      ),
                      IconButton(
                        key: const Key('rescue-comment-clear-reply'),
                        tooltip: 'Hủy phản hồi',
                        onPressed: state.isSending ? null : onClearReply,
                        icon: const Icon(Icons.close_rounded),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.s8),
              ],
              if (state.media.isNotEmpty) ...[
                SizedBox(
                  height: 74,
                  child: ListView.separated(
                    key: const Key('rescue-comment-media-list'),
                    scrollDirection: Axis.horizontal,
                    itemCount: state.media.length,
                    separatorBuilder: (_, _) =>
                        const SizedBox(width: AppSpacing.s8),
                    itemBuilder: (context, index) {
                      final media = state.media[index];
                      return _DraftMediaTile(
                        media: media,
                        onRetry: () => onRetryMedia(media.localId),
                        onRemove: () => onRemoveMedia(media.localId),
                      );
                    },
                  ),
                ),
                const SizedBox(height: AppSpacing.s8),
              ],
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Semantics(
                    button: true,
                    enabled:
                        !state.commentsClosed &&
                        !state.isSending &&
                        state.media.length < 5,
                    label: 'Đính kèm ảnh hoặc video',
                    child: ExcludeSemantics(
                      child: IconButton(
                        key: const Key('rescue-comment-attach'),
                        tooltip: 'Đính kèm ảnh hoặc video',
                        onPressed:
                            !state.commentsClosed &&
                                !state.isSending &&
                                state.media.length < 5
                            ? onPickMedia
                            : null,
                        icon: const Icon(Icons.attach_file_rounded),
                        color: AppColors.deepGreen,
                      ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.s4),
                  Expanded(
                    child: Semantics(
                      textField: true,
                      enabled: !state.commentsClosed,
                      label: 'Nội dung bình luận, tối đa 500 ký tự',
                      child: TextField(
                        key: const Key('rescue-comment-field'),
                        controller: controller,
                        focusNode: focusNode,
                        enabled: !state.commentsClosed,
                        minLines: 1,
                        maxLines: 4,
                        maxLength: 500,
                        textCapitalization: TextCapitalization.sentences,
                        textInputAction: TextInputAction.newline,
                        decoration: const InputDecoration(
                          hintText: 'Chia sẻ manh mối an toàn…',
                          counterText: '',
                          contentPadding: EdgeInsets.symmetric(
                            horizontal: AppSpacing.s12,
                            vertical: AppSpacing.s12,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: AppSpacing.s4),
                  Semantics(
                    button: true,
                    enabled: state.canSend,
                    label: 'Gửi bình luận',
                    value: state.isSending ? 'Đang gửi' : null,
                    liveRegion: state.isSending,
                    child: ExcludeSemantics(
                      child: IconButton.filled(
                        key: const Key('rescue-comment-send'),
                        tooltip: 'Gửi bình luận',
                        onPressed: state.canSend ? onSend : null,
                        icon: state.isSending
                            ? const SizedBox.square(
                                dimension: 18,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: AppColors.white,
                                ),
                              )
                            : const Icon(Icons.send_rounded),
                        color: AppColors.white,
                        style: IconButton.styleFrom(
                          backgroundColor: AppColors.deepGreen,
                          disabledBackgroundColor: AppColors.surfaceVariant,
                          minimumSize: const Size.square(
                            AppControlSize.minTouchTarget,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DraftMediaTile extends StatelessWidget {
  const _DraftMediaTile({
    required this.media,
    required this.onRetry,
    required this.onRemove,
  });

  final RescueCommentDraftMedia media;
  final VoidCallback onRetry;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final statusText = switch (media.status) {
      RescueCommentUploadStatus.pending => 'Đang chờ',
      RescueCommentUploadStatus.uploading =>
        '${(media.progress * 100).round()}%',
      RescueCommentUploadStatus.uploaded => 'Đã tải',
      RescueCommentUploadStatus.failed => 'Tải lỗi',
    };
    return Semantics(
      container: true,
      label: '${media.isVideo ? 'Video' : 'Ảnh'} đính kèm, $statusText',
      child: Container(
        key: ValueKey('rescue-comment-media-${media.localId}'),
        width: 152,
        padding: const EdgeInsets.all(AppSpacing.s8),
        decoration: BoxDecoration(
          color: media.status == RescueCommentUploadStatus.failed
              ? AppColors.errorSoft
              : AppColors.surfaceContainer,
          borderRadius: BorderRadius.circular(AppRadius.sm),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            _LocalMediaPreview(media: media),
            const SizedBox(width: AppSpacing.s8),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    media.isVideo ? 'Video MP4' : 'Ảnh',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.captionStrong(),
                  ),
                  Text(
                    statusText,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.micro(
                      color: media.status == RescueCommentUploadStatus.failed
                          ? AppColors.error
                          : AppColors.textMuted,
                    ),
                  ),
                ],
              ),
            ),
            if (media.status == RescueCommentUploadStatus.failed)
              IconButton(
                tooltip: 'Thử tải lại',
                onPressed: onRetry,
                icon: const Icon(Icons.refresh_rounded),
              )
            else if (media.status != RescueCommentUploadStatus.uploading)
              IconButton(
                tooltip: 'Xóa tệp',
                onPressed: onRemove,
                icon: const Icon(Icons.close_rounded),
              ),
          ],
        ),
      ),
    );
  }
}

class _LocalMediaPreview extends StatelessWidget {
  const _LocalMediaPreview({required this.media});

  final RescueCommentDraftMedia media;

  @override
  Widget build(BuildContext context) {
    if (media.isVideo) {
      return const SizedBox.square(
        dimension: 44,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: AppColors.mint,
            borderRadius: BorderRadius.all(Radius.circular(AppRadius.sm)),
          ),
          child: Icon(Icons.play_arrow_rounded, color: AppColors.deepGreen),
        ),
      );
    }
    final file = File(media.path);
    if (!file.existsSync()) {
      return const SizedBox.square(
        dimension: 44,
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: AppColors.mint,
            borderRadius: BorderRadius.all(Radius.circular(AppRadius.sm)),
          ),
          child: Icon(Icons.image_outlined, color: AppColors.deepGreen),
        ),
      );
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppRadius.sm),
      child: Image.file(
        file,
        width: 44,
        height: 44,
        fit: BoxFit.cover,
        errorBuilder: (_, _, _) => const Icon(Icons.broken_image_outlined),
      ),
    );
  }
}

Widget _defaultCommentMedia(BuildContext context, RescueCommentMedia media) {
  if (media.isVideo) {
    return Container(
      key: ValueKey('rescue-comment-video-${media.mediaId}'),
      height: 168,
      decoration: BoxDecoration(
        color: AppColors.surfaceContainer,
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      alignment: Alignment.center,
      child: const Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.play_circle_outline_rounded,
            size: 48,
            color: AppColors.deepGreen,
          ),
          SizedBox(height: AppSpacing.s8),
          Text('Video đính kèm'),
        ],
      ),
    );
  }
  return ClipRRect(
    key: ValueKey('rescue-comment-image-${media.mediaId}'),
    borderRadius: BorderRadius.circular(AppRadius.md),
    child: Image.network(
      media.publicUrl.toString(),
      width: double.infinity,
      height: 220,
      fit: BoxFit.cover,
      semanticLabel: 'Ảnh đính kèm bình luận',
      errorBuilder: (_, _, _) => Container(
        height: 120,
        color: AppColors.surfaceContainer,
        alignment: Alignment.center,
        child: const Icon(
          Icons.broken_image_outlined,
          color: AppColors.textMuted,
        ),
      ),
    ),
  );
}

String _formatTime(DateTime value) {
  final local = value.toLocal();
  String two(int number) => number.toString().padLeft(2, '0');
  return '${two(local.hour)}:${two(local.minute)} • '
      '${two(local.day)}/${two(local.month)}/${local.year}';
}
