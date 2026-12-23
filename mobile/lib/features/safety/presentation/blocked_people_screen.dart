import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/router/app_navigation.dart';
import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_ui.dart';
import '../data/safety_api.dart';
import '../domain/safety_models.dart';

class BlockedPeopleScreen extends ConsumerStatefulWidget {
  const BlockedPeopleScreen({super.key});

  @override
  ConsumerState<BlockedPeopleScreen> createState() =>
      _BlockedPeopleScreenState();
}

class _BlockedPeopleScreenState extends ConsumerState<BlockedPeopleScreen> {
  String? _unblockingUserId;

  Future<void> _unblock(BlockedPerson person) async {
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _unblockingUserId = person.userId);
    try {
      await ref.read(safetySourceProvider).unblock(person.userId);
      ref.invalidate(blockedPeopleProvider);
      messenger.showSnackBar(
        SnackBar(content: Text('Đã bỏ chặn ${person.displayName}.')),
      );
    } on SafetyException catch (error) {
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    } finally {
      if (mounted) setState(() => _unblockingUserId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PawMatePageScaffold(
      key: const Key('blocked-people-screen'),
      topBar: PawMateTopBar(
        title: 'Người đã chặn',
        titleSpacing: AppSpacing.s8,
        leading: IconButton(
          tooltip: 'Quay lại',
          onPressed: () =>
              PawMateNavigation.backOrGo(context, '/profile/controls'),
          icon: const BackButtonIcon(),
        ),
      ),
      body: ref
          .watch(blockedPeopleProvider)
          .when(
            data: _buildPeople,
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, _) => PawMateStateView(
              type: PawMateStateType.error,
              title: 'Chưa tải được danh sách',
              message: error is SafetyException
                  ? error.message
                  : 'Chưa thực hiện được. Hãy thử lại.',
              primaryActionLabel: 'Thử lại',
              onPrimaryAction: () => ref.invalidate(blockedPeopleProvider),
            ),
          ),
    );
  }

  Widget _buildPeople(List<BlockedPerson> people) {
    if (people.isEmpty) {
      return const PawMateStateView(
        type: PawMateStateType.empty,
        title: 'Bạn chưa chặn ai',
        message: 'Bạn có thể chặn một người từ bình luận hoặc cuộc trò chuyện.',
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(AppSpacing.s16),
      itemCount: people.length,
      separatorBuilder: (_, _) => const SizedBox(height: AppSpacing.s8),
      itemBuilder: (_, index) {
        final person = people[index];
        return Row(
          children: [
            Expanded(
              child: Text(
                person.displayName,
                style: AppTextStyles.bodyStrong(),
              ),
            ),
            const SizedBox(width: AppSpacing.s8),
            TextButton(
              key: Key('unblock-${person.userId}'),
              onPressed: _unblockingUserId == null
                  ? () => _unblock(person)
                  : null,
              child: const Text('Bỏ chặn'),
            ),
          ],
        );
      },
    );
  }
}
