import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_ui.dart';
import '../data/safety_api.dart';
import '../domain/safety_models.dart';

const _maxNoteLength = 500;

enum _SafetyOption { report, block }

/// Offers to report [target] or to block the person behind it.
Future<void> showSafetyOptions(
  BuildContext context,
  WidgetRef ref, {
  required String title,
  required SafetyTarget target,
  required VoidCallback onBlocked,
}) async {
  final option = await showPawMateAdaptiveActionSheet<_SafetyOption>(
    context: context,
    title: title,
    actions: const [
      PawMateAdaptiveAction(
        key: Key('safety-option-report'),
        label: 'Báo cáo',
        value: _SafetyOption.report,
        icon: Icons.flag_outlined,
      ),
      PawMateAdaptiveAction(
        key: Key('safety-option-block'),
        label: 'Chặn người này',
        value: _SafetyOption.block,
        icon: Icons.block,
        isDestructiveAction: true,
      ),
    ],
    cancelLabel: 'Đóng',
  );
  if (option == null || !context.mounted) return;
  if (option == _SafetyOption.report) {
    await showReportSheet(context, target);
  } else if (await _block(context, ref, target)) {
    onBlocked();
  }
}

Future<void> showReportSheet(BuildContext context, SafetyTarget target) async {
  final messenger = ScaffoldMessenger.of(context);
  final sent = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    showDragHandle: true,
    backgroundColor: AppColors.surface,
    builder: (_) => _ReportSheet(target: target),
  );
  if (sent != true) return;
  messenger.showSnackBar(
    const SnackBar(
      content: Text('Đã gửi báo cáo. PawMate sẽ xem xét nội dung này.'),
    ),
  );
}

Future<bool> _block(
  BuildContext context,
  WidgetRef ref,
  SafetyTarget target,
) async {
  final messenger = ScaffoldMessenger.of(context);
  final source = ref.read(safetySourceProvider);
  final confirmed = await showPawMateAdaptiveDialog<bool>(
    context: context,
    title: 'Chặn người này?',
    message:
        'Hai bên sẽ không nhắn tin được cho nhau và không thấy bình luận của '
        'nhau. Người này không nhận được thông báo. Bạn có thể bỏ chặn trong '
        'Cài đặt.',
    actions: const [
      PawMateAdaptiveAction(label: 'Để sau', value: false),
      PawMateAdaptiveAction(
        key: Key('safety-block-confirm'),
        label: 'Chặn',
        value: true,
        isDestructiveAction: true,
      ),
    ],
  );
  if (confirmed != true) return false;
  try {
    await source.block(target);
    messenger.showSnackBar(const SnackBar(content: Text('Đã chặn người này.')));
    return true;
  } on SafetyException catch (error) {
    messenger.showSnackBar(SnackBar(content: Text(error.message)));
    return false;
  }
}

class _ReportSheet extends ConsumerStatefulWidget {
  const _ReportSheet({required this.target});

  final SafetyTarget target;

  @override
  ConsumerState<_ReportSheet> createState() => _ReportSheetState();
}

class _ReportSheetState extends ConsumerState<_ReportSheet> {
  final _note = TextEditingController();
  ReportReason? _reason;
  bool _isSending = false;
  String? _errorText;

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final reason = _reason;
    if (reason == null) {
      setState(() => _errorText = 'Hãy chọn một lý do.');
      return;
    }
    setState(() {
      _isSending = true;
      _errorText = null;
    });
    try {
      await ref
          .read(safetySourceProvider)
          .report(widget.target, reason: reason, note: _note.text);
      if (mounted) Navigator.of(context).pop(true);
    } on SafetyException catch (error) {
      if (!mounted) return;
      setState(() {
        _isSending = false;
        _errorText = error.message;
      });
    }
  }

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    key: const Key('report-sheet'),
    padding: EdgeInsets.fromLTRB(
      AppSpacing.s16,
      0,
      AppSpacing.s16,
      AppSpacing.s16 + MediaQuery.viewInsetsOf(context).bottom,
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text('Báo cáo nội dung', style: AppTextStyles.h4()),
        const SizedBox(height: AppSpacing.s4),
        Text(
          'Người đăng không biết ai đã báo cáo.',
          style: AppTextStyles.body(color: AppColors.textMuted),
        ),
        const SizedBox(height: AppSpacing.s8),
        RadioGroup<ReportReason>(
          groupValue: _reason,
          onChanged: (value) => setState(() {
            _reason = value;
            _errorText = null;
          }),
          child: Column(
            children: [
              for (final reason in ReportReason.values)
                RadioListTile<ReportReason>(
                  key: Key('report-reason-${reason.wireValue}'),
                  value: reason,
                  title: Text(reason.label),
                  contentPadding: EdgeInsets.zero,
                ),
            ],
          ),
        ),
        const SizedBox(height: AppSpacing.s8),
        TextField(
          key: const Key('report-note'),
          controller: _note,
          maxLength: _maxNoteLength,
          minLines: 2,
          maxLines: 4,
          decoration: const InputDecoration(
            labelText: 'Mô tả thêm (không bắt buộc)',
          ),
        ),
        if (_errorText case final message?) ...[
          const SizedBox(height: AppSpacing.s8),
          Semantics(
            liveRegion: true,
            child: Text(
              message,
              key: const Key('report-error'),
              style: AppTextStyles.body(
                color: PawMateStatusColors.of(context).error,
              ),
            ),
          ),
        ],
        const SizedBox(height: AppSpacing.s16),
        PawMateButton(
          key: const Key('report-submit'),
          label: 'Gửi báo cáo',
          isLoading: _isSending,
          onPressed: _isSending ? null : _submit,
        ),
      ],
    ),
  );
}
