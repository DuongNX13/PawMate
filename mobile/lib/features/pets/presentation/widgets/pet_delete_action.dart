import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../../app/theme/app_text_styles.dart';
import '../../../../app/theme/app_tokens.dart';
import '../../../../core/widgets/pawmate_adaptive.dart';
import '../../application/pet_list_provider.dart';
import '../../data/pet_api.dart';

/// Deletes one pet after the owner confirms, then calls [onDeleted] with
/// the name of the deleted pet.
class PetDeleteAction extends ConsumerStatefulWidget {
  const PetDeleteAction({
    super.key,
    required this.petId,
    required this.petName,
    required this.enabled,
    required this.onDeleted,
  });

  final String petId;
  final String petName;
  final bool enabled;
  final ValueChanged<String> onDeleted;

  @override
  ConsumerState<PetDeleteAction> createState() => _PetDeleteActionState();
}

class _PetDeleteActionState extends ConsumerState<PetDeleteAction> {
  bool _isDeleting = false;
  String? _error;

  Future<void> _delete() async {
    final petName = widget.petName;
    final confirmed = await showPawMateAdaptiveDialog<bool>(
      context: context,
      title: 'Xóa hồ sơ của $petName?',
      message:
          'Lịch nhắc và hồ sơ sức khỏe của bé cũng không còn trong app. Bạn không thể hoàn tác.',
      actions: const [
        PawMateAdaptiveAction(label: 'Giữ lại', value: false),
        PawMateAdaptiveAction(
          key: Key('pet-delete-confirm-button'),
          label: 'Xóa hồ sơ',
          value: true,
          isDestructiveAction: true,
        ),
      ],
    );
    if (confirmed != true || !mounted) return;

    setState(() {
      _isDeleting = true;
      _error = null;
    });
    try {
      await ref.read(petListProvider.notifier).deletePet(widget.petId);
      if (mounted) widget.onDeleted(petName);
    } on PetApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _isDeleting = false;
        _error = error.message;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final error = _error;
    return Column(
      children: [
        Center(
          child: TextButton.icon(
            key: const Key('pet-form-delete-button'),
            style: TextButton.styleFrom(foregroundColor: AppColors.error),
            onPressed: widget.enabled && !_isDeleting ? _delete : null,
            icon: const Icon(Icons.delete_outline_rounded),
            label: Text(_isDeleting ? 'Đang xóa...' : 'Xóa hồ sơ thú cưng'),
          ),
        ),
        if (error != null)
          Semantics(
            liveRegion: true,
            child: Text(
              error,
              textAlign: TextAlign.center,
              style: AppTextStyles.bodyStrong(color: AppColors.error),
            ),
          ),
      ],
    );
  }
}
