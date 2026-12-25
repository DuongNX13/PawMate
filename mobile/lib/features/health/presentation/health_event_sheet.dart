import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../application/health_record_providers.dart';
import '../data/health_record_api.dart';
import '../domain/health_record.dart';

Future<void> showHealthEventSheet(
  BuildContext context, {
  required HealthRecord event,
  required String when,
}) => showModalBottomSheet<void>(
  context: context,
  isScrollControlled: true,
  useSafeArea: true,
  showDragHandle: true,
  backgroundColor: AppColors.surface,
  builder: (_) => HealthEventSheet(event: event, when: when),
);

class HealthEventSheet extends ConsumerStatefulWidget {
  const HealthEventSheet({super.key, required this.event, required this.when});

  final HealthRecord event;
  final String when;

  @override
  ConsumerState<HealthEventSheet> createState() => _HealthEventSheetState();
}

class _HealthEventSheetState extends ConsumerState<HealthEventSheet> {
  bool _asking = false;
  bool _deleting = false;
  String? _error;

  Future<void> _delete() async {
    setState(() {
      _deleting = true;
      _error = null;
    });
    try {
      final token = await ref.read(healthRecordAccessTokenProvider.future);
      if (token == null) {
        throw const HealthRecordApiException(
          'Bạn cần đăng nhập để xóa sự kiện.',
        );
      }
      await ref
          .read(healthRecordApiProvider)
          .deleteRecord(
            widget.event.petId,
            widget.event.id,
            accessToken: token,
          );
      ref.invalidate(healthRecordListProvider);
      if (mounted) Navigator.of(context).pop();
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _deleting = false;
        _error = error is HealthRecordApiException
            ? error.message
            : 'Chưa xóa được sự kiện. Vui lòng thử lại.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final note = widget.event.displayNote.trim();
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.s24,
        0,
        AppSpacing.s24,
        AppSpacing.s24,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(widget.event.displayTitle, style: AppTextStyles.h4()),
          const SizedBox(height: AppSpacing.s4),
          Text(widget.when, style: AppTextStyles.caption()),
          if (note.isNotEmpty) ...[
            const SizedBox(height: AppSpacing.s12),
            Text(note, style: AppTextStyles.body()),
          ],
          const SizedBox(height: AppSpacing.s24),
          if (_asking)
            Text(
              'Xóa sự kiện này? Bạn sẽ không lấy lại được.',
              style: AppTextStyles.bodyStrong(),
            ),
          if (_error case final error?)
            Semantics(
              liveRegion: true,
              child: Text(
                error,
                style: AppTextStyles.bodyCompact(color: AppColors.error),
              ),
            ),
          const SizedBox(height: AppSpacing.s8),
          if (_asking) ...[
            PawMateButton(
              key: const Key('health-event-delete-confirm'),
              label: 'Xóa',
              variant: PawMateButtonVariant.danger,
              isLoading: _deleting,
              onPressed: _deleting ? null : _delete,
            ),
            const SizedBox(height: AppSpacing.s8),
            PawMateButton(
              label: 'Giữ lại',
              variant: PawMateButtonVariant.secondary,
              onPressed: _deleting
                  ? null
                  : () => setState(() => _asking = false),
            ),
          ] else
            PawMateButton(
              label: 'Xóa sự kiện',
              variant: PawMateButtonVariant.secondary,
              leadingIcon: Icons.delete_outline_rounded,
              onPressed: () => setState(() => _asking = true),
            ),
        ],
      ),
    );
  }
}
