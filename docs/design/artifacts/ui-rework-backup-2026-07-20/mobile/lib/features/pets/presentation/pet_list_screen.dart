import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_bottom_nav.dart';
import '../../../core/widgets/pawmate_skeleton.dart';
import '../../../core/widgets/pawmate_state_view.dart';
import '../../auth/application/auth_session_coordinator.dart';
import '../../reminders/application/reminder_providers.dart';
import '../../reminders/domain/reminder.dart';
import '../application/pet_list_provider.dart';
import '../domain/pet_profile.dart';
import 'widgets/pet_avatar_media.dart';

class PetHomeScreen extends ConsumerWidget {
  const PetHomeScreen({super.key, this.now});

  final DateTime? now;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cachedPets = ref.watch(petListProvider);
    final backendPetsState = ref.watch(petBackendListProvider);
    final sessionState = ref.watch(authSessionSnapshotProvider);
    final remindersState = ref.watch(upcomingRemindersProvider);
    final selectedPetId = ref.watch(selectedPetIdProvider);
    final pets = backendPetsState.maybeWhen(
      data: (items) => items,
      orElse: () => cachedPets,
    );
    final selectedPet = pets.isEmpty
        ? null
        : pets.firstWhere(
            (pet) => pet.id == selectedPetId,
            orElse: () => pets.first,
          );
    final primaryReminder = remindersState.maybeWhen(
      data: (items) => _reminderForSelectedPet(items, selectedPet?.id),
      orElse: () => null,
    );
    final displayName = sessionState.maybeWhen(
      data: (session) => _homeGreetingName(session?.user.displayName),
      orElse: () => 'bạn',
    );
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      bottomNavigationBar: const PawMateBottomNav(currentRoute: '/pets'),
      body: LayoutBuilder(
        builder: (context, constraints) {
          if (pets.isEmpty && backendPetsState.isLoading) {
            return const _PetListLoadingState();
          }

          if (pets.isEmpty && backendPetsState.hasError) {
            return _PetSyncError(
              message: _petSyncErrorMessage(backendPetsState.error!),
              onRetry: () => ref.invalidate(petBackendListProvider),
            );
          }

          if (pets.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircleAvatar(
                      radius: 42,
                      backgroundColor: colorScheme.primaryContainer,
                      child: Icon(
                        Icons.pets_outlined,
                        size: 36,
                        color: colorScheme.primary,
                      ),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      'Chưa có thú cưng nào',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Thêm hồ sơ đầu tiên để theo dõi thông tin và sức khỏe của bé.',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 20),
                    FilledButton.icon(
                      onPressed: () => _openPetForm(context, returnTo: '/pets'),
                      icon: const Icon(Icons.add),
                      label: const Text('Thêm thú cưng'),
                    ),
                  ],
                ),
              ),
            );
          }

          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: EdgeInsets.fromLTRB(
                    16,
                    MediaQuery.paddingOf(context).top + 10,
                    16,
                    8,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _HomeHeader(
                        displayName: displayName,
                        onOpenVetList: () => context.go('/vets/list'),
                        onOpenNotifications: () => context.go('/notifications'),
                        onOpenProfile: () => context.go('/profile'),
                      ),
                      const SizedBox(height: 20),
                      Text(
                        'Chào buổi sáng, $displayName!',
                        style: AppTextStyles.bodyStrong(),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Hôm nay thú cưng của bạn thế nào?',
                        style: AppTextStyles.bodyCompact(),
                      ),
                      const SizedBox(height: 24),
                      _HomePetCarousel(
                        pets: pets,
                        selectedPetId: selectedPet?.id,
                        onPetTap: (pet) {
                          ref
                              .read(selectedPetIdProvider.notifier)
                              .select(pet.id);
                          context.go('/pets/${pet.id}');
                        },
                      ),
                      const SizedBox(height: 32),
                      if (backendPetsState.hasError) ...[
                        _PetSyncBanner(
                          message: _petSyncErrorMessage(
                            backendPetsState.error!,
                          ),
                          onRetry: () => ref.invalidate(petBackendListProvider),
                        ),
                        const SizedBox(height: 12),
                      ],
                      _HomeEntrySection(
                        selectedPet: selectedPet,
                        reminder: primaryReminder,
                        now: now ?? DateTime.now(),
                      ),
                    ],
                  ),
                ),
              ),
              const SliverToBoxAdapter(child: SizedBox(height: 132)),
            ],
          );
        },
      ),
    );
  }
}

Reminder? _reminderForSelectedPet(
  List<Reminder> reminders,
  String? selectedPetId,
) {
  if (reminders.isEmpty) {
    return null;
  }
  if (selectedPetId == null) {
    return reminders.first;
  }
  for (final reminder in reminders) {
    if (reminder.petId == selectedPetId) {
      return reminder;
    }
  }
  return null;
}

String _homeGreetingName(String? displayName) {
  final normalized = displayName?.trim();
  if (normalized == null || normalized.isEmpty) {
    return 'bạn';
  }
  return normalized.split(RegExp(r'\s+')).last;
}

String _initials(String displayName) {
  final parts = displayName
      .trim()
      .split(RegExp(r'\s+'))
      .where((part) => part.isNotEmpty)
      .toList(growable: false);
  if (parts.isEmpty) {
    return 'PM';
  }
  if (parts.length == 1) {
    return parts.first.characters.first.toUpperCase();
  }
  return '${parts.first.characters.first}${parts.last.characters.first}'
      .toUpperCase();
}

String _homeReminderSubtitle(Reminder reminder, DateTime now) {
  final dueAt = reminder.dueAt.toLocal();
  final today = DateTime(now.year, now.month, now.day);
  final dueDate = DateTime(dueAt.year, dueAt.month, dueAt.day);
  final difference = dueDate.difference(today).inDays;
  final hour = dueAt.hour.toString().padLeft(2, '0');
  final minute = dueAt.minute.toString().padLeft(2, '0');
  final dateLabel = switch (difference) {
    0 => 'Hôm nay',
    1 => 'Ngày mai',
    _ =>
      '${dueAt.day.toString().padLeft(2, '0')}/'
          '${dueAt.month.toString().padLeft(2, '0')}/${dueAt.year}',
  };
  final note = reminder.note?.trim();
  return note == null || note.isEmpty
      ? '$dateLabel, $hour:$minute'
      : '$dateLabel, $hour:$minute • $note';
}

String _homePetHealthLabel(String healthStatus) {
  return switch (healthStatus.trim().toLowerCase()) {
    'healthy' || 'good' => 'KHỎE',
    'needs_vaccine' => 'CẦN TIÊM',
    _ => 'THEO DÕI',
  };
}

class PetListScreen extends ConsumerWidget {
  const PetListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cachedPets = ref.watch(petListProvider);
    final backendPetsState = ref.watch(petBackendListProvider);
    final pets = backendPetsState.maybeWhen(
      data: (items) => items,
      orElse: () => cachedPets,
    );
    final theme = Theme.of(context);

    return Scaffold(
      bottomNavigationBar: const PawMateBottomNav(currentRoute: '/pets'),
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            if (pets.isEmpty && backendPetsState.isLoading) {
              return const _PetListLoadingState();
            }

            if (pets.isEmpty && backendPetsState.hasError) {
              return _PetSyncError(
                message: _petSyncErrorMessage(backendPetsState.error!),
                onRetry: () => ref.invalidate(petBackendListProvider),
              );
            }

            if (pets.isEmpty) {
              return _EmptyPetListState(
                onCreate: () => _openPetForm(context, returnTo: '/pets/list'),
              );
            }

            final heroPet = pets.first;
            final secondaryPets = pets.skip(1).toList();
            final useTwoColumns = constraints.maxWidth >= 430;

            return CustomScrollView(
              slivers: [
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _PetListHeader(
                          onOpenNotifications: () =>
                              context.go('/notifications'),
                          onOpenSearch: () => context.go('/pets/list'),
                        ),
                        const SizedBox(height: 18),
                        Text(
                          'Chào buổi sáng, Nam!',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.headlineLarge?.copyWith(
                            color: AppColors.textPrimary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          'Cùng chăm sóc các bạn nhỏ hôm nay nhé.',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.bodyLarge?.copyWith(
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 28),
                        _FeaturedPetCard(
                          pet: heroPet,
                          onTap: () => context.go('/pets/${heroPet.id}'),
                        ),
                        if (backendPetsState.hasError) ...[
                          const SizedBox(height: 14),
                          _PetSyncBanner(
                            message: _petSyncErrorMessage(
                              backendPetsState.error!,
                            ),
                            onRetry: () =>
                                ref.invalidate(petBackendListProvider),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 140),
                  sliver: SliverGrid(
                    gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: useTwoColumns ? 3 : 2,
                      crossAxisSpacing: 16,
                      mainAxisSpacing: 16,
                      childAspectRatio: useTwoColumns ? 0.72 : 0.66,
                    ),
                    delegate: SliverChildBuilderDelegate((context, index) {
                      if (index == secondaryPets.length) {
                        return _PetListAddCard(
                          onTap: () =>
                              _openPetForm(context, returnTo: '/pets/list'),
                        );
                      }

                      final pet = secondaryPets[index];
                      return _PetGridCard(
                        pet: pet,
                        onTap: () => context.go('/pets/${pet.id}'),
                      );
                    }, childCount: secondaryPets.length + 1),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _HomeHeader extends StatelessWidget {
  const _HomeHeader({
    required this.displayName,
    required this.onOpenVetList,
    required this.onOpenNotifications,
    required this.onOpenProfile,
  });

  final String displayName;
  final VoidCallback onOpenVetList;
  final VoidCallback onOpenNotifications;
  final VoidCallback onOpenProfile;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Row(
      children: [
        Icon(Icons.pets_rounded, size: 22, color: theme.colorScheme.primary),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            'PawMate',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: theme.textTheme.titleLarge?.copyWith(
              color: theme.colorScheme.primary,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
        IconButton(
          key: const Key('home-vet-search-action'),
          tooltip: 'Tìm phòng khám',
          onPressed: onOpenVetList,
          icon: const Icon(Icons.search_rounded),
          visualDensity: VisualDensity.compact,
        ),
        IconButton(
          tooltip: 'Thông báo',
          onPressed: onOpenNotifications,
          icon: const Icon(Icons.notifications_none_rounded),
          visualDensity: VisualDensity.compact,
        ),
        InkWell(
          key: const Key('home-profile-action'),
          onTap: onOpenProfile,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          child: Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: AppColors.secondarySoft,
              borderRadius: BorderRadius.circular(AppRadius.pill),
              border: Border.all(color: AppColors.border),
            ),
            child: Center(
              child: Text(
                _initials(displayName),
                style: AppTextStyles.captionStrong(
                  color: theme.colorScheme.primary,
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _HomePetCarousel extends StatelessWidget {
  const _HomePetCarousel({
    required this.pets,
    required this.selectedPetId,
    required this.onPetTap,
  });

  final List<PetProfile> pets;
  final String? selectedPetId;
  final ValueChanged<PetProfile> onPetTap;

  @override
  Widget build(BuildContext context) {
    final visiblePets = pets.take(2).toList();

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      clipBehavior: Clip.none,
      child: Row(
        children: [
          for (var index = 0; index < visiblePets.length; index++) ...[
            _HomePetAvatar(
              pet: visiblePets[index],
              selected: visiblePets[index].id == selectedPetId,
              statusLabel: _homePetHealthLabel(visiblePets[index].healthStatus),
              statusColor: visiblePets[index].healthStatus == 'needs_vaccine'
                  ? AppColors.primary500
                  : AppColors.careGreen,
              onTap: () => onPetTap(visiblePets[index]),
            ),
            const SizedBox(width: 40),
          ],
          _AddPetAvatar(onTap: () => _openPetForm(context, returnTo: '/pets')),
        ],
      ),
    );
  }
}

class _HomePetAvatar extends StatelessWidget {
  const _HomePetAvatar({
    required this.pet,
    required this.statusLabel,
    required this.statusColor,
    required this.selected,
    required this.onTap,
  });

  final PetProfile pet;
  final String statusLabel;
  final Color statusColor;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return InkWell(
      key: Key('home-pet-avatar-${pet.id}'),
      onTap: onTap,
      borderRadius: BorderRadius.circular(44),
      child: SizedBox(
        width: 104,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 104,
                  height: 104,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: AppColors.surfaceMuted,
                    border: Border.all(
                      color: selected ? statusColor : AppColors.borderStrong,
                      width: 2,
                    ),
                    boxShadow: AppShadows.soft,
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: PetAvatarMedia(
                    source: pet.avatarPath,
                    semanticLabel: 'Ảnh ${pet.name}',
                    fallback: Icon(
                      pet.species == 'cat'
                          ? Icons.cruelty_free_rounded
                          : Icons.pets_rounded,
                      color: AppColors.careGreen,
                      size: 34,
                    ),
                  ),
                ),
                Positioned(
                  right: -7,
                  bottom: 8,
                  child: _MiniStatusBadge(
                    label: statusLabel,
                    backgroundColor: statusColor,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              pet.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.labelLarge?.copyWith(
                color: AppColors.textPrimary,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AddPetAvatar extends StatelessWidget {
  const _AddPetAvatar({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return InkWell(
      key: const Key('home-add-pet-avatar'),
      onTap: onTap,
      borderRadius: BorderRadius.circular(44),
      child: SizedBox(
        width: 104,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 104,
              height: 104,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppColors.surface,
                border: Border.all(color: AppColors.border, width: 1.3),
              ),
              child: Icon(
                Icons.add_rounded,
                size: 28,
                color: theme.colorScheme.primary,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Thêm',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.labelLarge?.copyWith(
                color: AppColors.label,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MiniStatusBadge extends StatelessWidget {
  const _MiniStatusBadge({required this.label, required this.backgroundColor});

  final String label;
  final Color backgroundColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(AppRadius.pill),
        border: Border.all(color: Colors.white, width: 1.5),
      ),
      child: Text(
        label,
        maxLines: 1,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: Colors.white,
          fontWeight: FontWeight.w700,
          height: 1.0,
        ),
      ),
    );
  }
}

class _HomeEntrySection extends StatelessWidget {
  const _HomeEntrySection({
    required this.selectedPet,
    required this.reminder,
    required this.now,
  });

  final PetProfile? selectedPet;
  final Reminder? reminder;
  final DateTime now;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _HomeHealthReminderCard(
          pet: selectedPet,
          reminder: reminder,
          now: now,
          onOpenTimeline: () => context.go('/health'),
          onBookReminder: () => context.go('/health/reminders'),
        ),
        const SizedBox(height: 12),
        _HomeEmergencyBanner(onTap: () => context.go('/rescue')),
        const SizedBox(height: 12),
        _HomeMainCards(
          onFindVet: () => context.go('/vets/map'),
          onOpenVetDetail: () => context.go('/vets/pethome-q7'),
          onOpenAdoption: () => context.go('/adoption'),
        ),
      ],
    );
  }
}

class _HomeHealthReminderCard extends StatelessWidget {
  const _HomeHealthReminderCard({
    required this.pet,
    required this.reminder,
    required this.now,
    required this.onOpenTimeline,
    required this.onBookReminder,
  });

  final PetProfile? pet;
  final Reminder? reminder;
  final DateTime now;
  final VoidCallback onOpenTimeline;
  final VoidCallback onBookReminder;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return Container(
      decoration: BoxDecoration(
        color: colorScheme.surface,
        borderRadius: BorderRadius.circular(18),
        boxShadow: AppShadows.soft,
      ),
      child: InkWell(
        key: const Key('home-health-reminder-card'),
        onTap: onOpenTimeline,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.favorite_rounded, color: colorScheme.primary),
                  const SizedBox(width: 8),
                  Flexible(
                    child: Text(
                      'LỊCH NHẮC SỨC KHỎE',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelMedium?.copyWith(
                        color: colorScheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                reminder?.title ??
                    (pet == null
                        ? 'Theo dõi sức khỏe thú cưng'
                        : 'Chưa có lịch nhắc cho ${pet!.name}'),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.titleLarge?.copyWith(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                reminder == null
                    ? 'Tạo lịch tiêm phòng, tẩy giun hoặc tái khám.'
                    : _homeReminderSubtitle(reminder!, now),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.bodySmall,
              ),
              const SizedBox(height: 4),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  FilledButton(
                    key: const Key('home-book-reminder-cta'),
                    onPressed: onBookReminder,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size(88, 36),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      textStyle: theme.textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    child: Text(reminder == null ? 'Tạo lịch' : 'Xác nhận'),
                  ),
                  OutlinedButton(
                    onPressed: () {},
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(74, 36),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      side: const BorderSide(color: AppColors.border),
                      textStyle: theme.textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    child: const Text('Để sau'),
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

class _HomeEmergencyBanner extends StatelessWidget {
  const _HomeEmergencyBanner({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Material(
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
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: Colors.white.withValues(alpha: 0.82),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Mất Poodle trắng tại P. Tân Q...',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelLarge?.copyWith(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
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
    );
  }
}

class _HomeMainCards extends StatelessWidget {
  const _HomeMainCards({
    required this.onFindVet,
    required this.onOpenVetDetail,
    required this.onOpenAdoption,
  });

  final VoidCallback onFindVet;
  final VoidCallback onOpenVetDetail;
  final VoidCallback onOpenAdoption;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth < 350) {
          return Column(
            children: [
              _NearbyVetCard(onFindVet: onFindVet, onTap: onOpenVetDetail),
              const SizedBox(height: 12),
              _AdoptionTeaserCard(onTap: onOpenAdoption),
            ],
          );
        }

        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: _NearbyVetCard(
                onFindVet: onFindVet,
                onTap: onOpenVetDetail,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(child: _AdoptionTeaserCard(onTap: onOpenAdoption)),
          ],
        );
      },
    );
  }
}

class _NearbyVetCard extends StatelessWidget {
  const _NearbyVetCard({required this.onFindVet, required this.onTap});

  final VoidCallback onFindVet;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Material(
      color: const Color(0xFFE7F1E4),
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        key: const Key('home-nearby-vet-card'),
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'PHÒNG KHÁM GẦN BẠN',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.labelSmall?.copyWith(
                  color: AppColors.secondary500.withValues(alpha: 0.72),
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 14),
              Text(
                'PetHome Q7',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.titleMedium?.copyWith(
                  color: AppColors.secondary500,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                '★ 4.8 (120+)',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.labelMedium?.copyWith(
                  color: AppColors.secondary500,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 18),
              SizedBox(
                height: 34,
                child: FilledButton.icon(
                  key: const Key('home-find-vet-shortcut'),
                  onPressed: onFindVet,
                  icon: const Icon(Icons.call_rounded, size: 15),
                  label: const Text('Gọi ngay'),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size.fromHeight(34),
                    backgroundColor: AppColors.secondary500,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    textStyle: theme.textTheme.labelMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AdoptionTeaserCard extends StatelessWidget {
  const _AdoptionTeaserCard({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Material(
      color: AppColors.surfaceMuted,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: InkWell(
        key: const Key('home-adoption-card'),
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        child: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.lg),
            border: Border.all(color: AppColors.border.withValues(alpha: 0.45)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                height: 84,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(14),
                  color: AppColors.surfaceContainer,
                ),
                clipBehavior: Clip.antiAlias,
                child: Image.asset(
                  'assets/images/pets/home_adoption_golden.png',
                  fit: BoxFit.cover,
                  width: double.infinity,
                  semanticLabel: 'Chó Golden đang tìm gia đình nhận nuôi',
                ),
              ),
              const SizedBox(height: 10),
              Text(
                'Tìm nhà cho Golden',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.labelLarge?.copyWith(
                  color: AppColors.textPrimary,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                '2 tháng tuổi • Hiền lành',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.textTheme.bodySmall,
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'NHẬN NUÔI',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  Text(
                    key: const Key('home-adoption-view-more'),
                    'Xem thêm',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: AppColors.primary500,
                      fontWeight: FontWeight.w700,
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

class _PetListHeader extends StatelessWidget {
  const _PetListHeader({
    required this.onOpenNotifications,
    required this.onOpenSearch,
  });

  final VoidCallback onOpenNotifications;
  final VoidCallback onOpenSearch;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Row(
      children: [
        const CircleAvatar(
          radius: 24,
          backgroundColor: AppColors.secondarySoft,
          child: Icon(Icons.person_rounded, color: AppColors.secondary500),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Text(
            'PawMate',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: theme.textTheme.headlineLarge?.copyWith(
              color: AppColors.primary700,
              fontWeight: FontWeight.w700,
              height: 1,
            ),
          ),
        ),
        IconButton(
          tooltip: 'Thông báo',
          onPressed: onOpenNotifications,
          icon: const Icon(Icons.notifications_none_rounded),
        ),
        IconButton(
          tooltip: 'Tìm thú cưng',
          onPressed: onOpenSearch,
          icon: const Icon(Icons.search_rounded),
        ),
      ],
    );
  }
}

class _FeaturedPetCard extends StatelessWidget {
  const _FeaturedPetCard({required this.pet, required this.onTap});

  final PetProfile pet;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final statusColor = _petStatusColor(context, pet.healthStatus);

    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(28),
      child: InkWell(
        key: Key('pet-list-featured-${pet.id}'),
        onTap: onTap,
        borderRadius: BorderRadius.circular(28),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(28),
            border: Border.all(color: AppColors.border.withValues(alpha: 0.55)),
            boxShadow: AppShadows.soft,
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                height: 192,
                width: double.infinity,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    PetAvatarMedia(
                      key: Key('pet-list-avatar-${pet.id}'),
                      source: pet.avatarPath,
                      semanticLabel: 'Ảnh của ${pet.name}',
                      fallback: DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: _petHeroGradient(pet),
                          ),
                        ),
                        child: Center(
                          child: Icon(
                            pet.species == 'cat'
                                ? Icons.cruelty_free_rounded
                                : Icons.pets_rounded,
                            color: Colors.white.withValues(alpha: 0.92),
                            size: 78,
                          ),
                        ),
                      ),
                    ),
                    Positioned(
                      right: 28,
                      top: 30,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 22,
                          vertical: 12,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.88),
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                          boxShadow: AppShadows.soft,
                        ),
                        child: Text(
                          pet.name.toUpperCase(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.textTheme.titleMedium?.copyWith(
                            color: AppColors.primary700,
                            fontWeight: FontWeight.w700,
                            height: 1,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(22, 22, 22, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                pet.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.headlineSmall?.copyWith(
                                  color: AppColors.textPrimary,
                                  fontWeight: FontWeight.w700,
                                  height: 1.05,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                '${_petSpeciesLabel(pet.species)} ${pet.breed} • ${_petAgeLabel(pet.dateOfBirth)}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: theme.textTheme.bodyMedium?.copyWith(
                                  color: AppColors.textSecondary,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 14),
                        _PetStatusChip(
                          label: _petHealthLabel(pet.healthStatus),
                          color: statusColor,
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    Wrap(
                      spacing: 12,
                      runSpacing: 12,
                      children: [
                        _PetInfoPill(
                          icon: Icons.vaccines_outlined,
                          label: pet.healthStatus == 'needs_vaccine'
                              ? 'Cần tiêm phòng'
                              : 'Đã tiêm phòng',
                        ),
                        _PetInfoPill(
                          icon: Icons.calendar_month_outlined,
                          label: 'Lịch hẹn: 20/05',
                          accent: AppColors.primary500,
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PetGridCard extends StatelessWidget {
  const _PetGridCard({required this.pet, required this.onTap});

  final PetProfile pet;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(22),
      child: InkWell(
        key: Key('pet-list-card-${pet.id}'),
        onTap: onTap,
        borderRadius: BorderRadius.circular(22),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: AppColors.border.withValues(alpha: 0.55)),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: PetAvatarMedia(
                  key: Key('pet-list-avatar-${pet.id}'),
                  source: pet.avatarPath,
                  semanticLabel: 'Ảnh của ${pet.name}',
                  fallback: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: _petHeroGradient(pet),
                      ),
                    ),
                    child: Center(
                      child: Icon(
                        pet.species == 'cat'
                            ? Icons.cruelty_free_rounded
                            : Icons.pets_rounded,
                        color: Colors.white.withValues(alpha: 0.92),
                        size: 42,
                      ),
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      pet.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.headlineSmall?.copyWith(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w700,
                        height: 1,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '${_petSpeciesLabel(pet.species)} • ${_petAgeLabel(pet.dateOfBirth)}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.titleMedium?.copyWith(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PetListAddCard extends StatelessWidget {
  const _PetListAddCard({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(28),
      child: InkWell(
        key: const Key('pet-list-add-card'),
        onTap: onTap,
        borderRadius: BorderRadius.circular(28),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(28),
            border: Border.all(
              color: AppColors.border.withValues(alpha: 0.9),
              width: 1.4,
            ),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 58,
                height: 58,
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.circular(AppRadius.pill),
                  boxShadow: AppShadows.soft,
                ),
                child: const Icon(
                  Icons.add_rounded,
                  color: AppColors.primary700,
                  size: 34,
                ),
              ),
              const SizedBox(height: 18),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: Text(
                  'Thêm thú cưng',
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: theme.textTheme.titleLarge?.copyWith(
                    color: AppColors.textSecondary,
                    fontWeight: FontWeight.w700,
                    height: 1.1,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _EmptyPetListState extends StatelessWidget {
  const _EmptyPetListState({required this.onCreate});

  final VoidCallback onCreate;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(32, 16, 32, 28),
      child: Column(
        children: [
          const _PetEmptyHeader(),
          const SizedBox(height: 36),
          Image.asset(
            'assets/images/pets/empty_first_pet.png',
            key: const Key('pet-list-empty-illustration'),
            width: 280,
            height: 280,
            fit: BoxFit.contain,
          ),
          const SizedBox(height: 24),
          Text(
            'Thêm thú cưng đầu tiên',
            textAlign: TextAlign.center,
            style: theme.textTheme.headlineMedium?.copyWith(
              color: AppColors.primary500,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 24),
          const _PetEmptyBenefit(label: 'Theo dõi lịch tiêm phòng & sức khỏe'),
          const SizedBox(height: 16),
          const _PetEmptyBenefit(label: 'Nhận cảnh báo cứu hộ kịp thời'),
          const SizedBox(height: 28),
          SizedBox(
            width: double.infinity,
            height: 52,
            child: FilledButton.icon(
              key: const Key('pet-list-empty-create-button'),
              onPressed: onCreate,
              icon: const Icon(Icons.add_circle_outline_rounded),
              label: const Text('Thêm hồ sơ thú cưng'),
            ),
          ),
        ],
      ),
    );
  }
}

class _PetEmptyHeader extends StatelessWidget {
  const _PetEmptyHeader();

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        const Icon(Icons.pets_rounded, color: AppColors.primary700, size: 28),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            'PawMate',
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
              color: AppColors.primary700,
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
        IconButton(
          tooltip: 'Thông báo',
          onPressed: () => context.go('/notifications'),
          icon: const Icon(Icons.notifications_none_rounded),
        ),
      ],
    );
  }
}

class _PetEmptyBenefit extends StatelessWidget {
  const _PetEmptyBenefit({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.border.withValues(alpha: 0.6)),
      ),
      child: Row(
        children: [
          const CircleAvatar(
            radius: 12,
            backgroundColor: AppColors.successSoft,
            child: Icon(
              Icons.check_rounded,
              size: 17,
              color: AppColors.careGreenStrong,
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Text(
              label,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppColors.textSecondary,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PetStatusChip extends StatelessWidget {
  const _PetStatusChip({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.18),
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        label,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: Theme.of(context).textTheme.titleMedium?.copyWith(
          color: color,
          fontWeight: FontWeight.w700,
          height: 1,
        ),
      ),
    );
  }
}

class _PetInfoPill extends StatelessWidget {
  const _PetInfoPill({
    required this.icon,
    required this.label,
    this.accent = AppColors.secondary500,
  });

  final IconData icon;
  final String label;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      decoration: BoxDecoration(
        color: accent.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: accent.withValues(alpha: 0.22)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: accent, size: 22),
          const SizedBox(width: 10),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                color: accent,
                fontWeight: FontWeight.w700,
                height: 1,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PetSyncBanner extends StatelessWidget {
  const _PetSyncBanner({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: colorScheme.errorContainer.withValues(alpha: 0.45),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          Icon(Icons.sync_problem_rounded, color: colorScheme.error),
          const SizedBox(width: 10),
          Expanded(child: Text(message)),
          TextButton(onPressed: onRetry, child: const Text('Thử lại')),
        ],
      ),
    );
  }
}

class _PetSyncError extends StatelessWidget {
  const _PetSyncError({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return PawMateStateView(
      key: const Key('pet-list-error-state'),
      type: PawMateStateType.offline,
      title: 'Không tải được dữ liệu',
      message: message,
      primaryActionLabel: 'Thử lại',
      onPrimaryAction: onRetry,
    );
  }
}

class _PetListLoadingState extends StatelessWidget {
  const _PetListLoadingState();

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      key: const Key('pet-list-loading-state'),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const PawMateSkeleton(width: 44, height: 44, circular: true),
              const SizedBox(width: 12),
              const PawMateSkeleton(width: 128, height: 28),
              const Spacer(),
              const PawMateSkeleton(width: 40, height: 40, circular: true),
              const SizedBox(width: 8),
              const PawMateSkeleton(width: 40, height: 40, circular: true),
            ],
          ),
          const SizedBox(height: 34),
          const PawMateSkeleton(width: 270, height: 32),
          const SizedBox(height: 10),
          const PawMateSkeleton(width: 220, height: 20),
          const SizedBox(height: 26),
          const PawMateSkeleton(
            width: double.infinity,
            height: 398,
            borderRadius: 24,
          ),
          const SizedBox(height: 16),
          Row(
            children: const [
              Expanded(
                child: PawMateSkeleton(
                  width: double.infinity,
                  height: 210,
                  borderRadius: 24,
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: PawMateSkeleton(
                  width: double.infinity,
                  height: 210,
                  borderRadius: 24,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

List<Color> _petHeroGradient(PetProfile pet) {
  if (pet.species == 'cat') {
    return const [Color(0xFF3A2A1E), Color(0xFFB78555)];
  }
  return const [Color(0xFFB9DDC6), Color(0xFF6B8B62)];
}

void _openPetForm(BuildContext context, {required String returnTo}) {
  context.go(
    Uri(
      path: '/pets/create',
      queryParameters: {'returnTo': returnTo},
    ).toString(),
  );
}

String _petSpeciesLabel(String species) {
  switch (species) {
    case 'dog':
      return 'Chó';
    case 'cat':
      return 'Mèo';
    default:
      return 'Khác';
  }
}

String _petAgeLabel(DateTime? dateOfBirth) {
  if (dateOfBirth == null) {
    return 'Chưa cập nhật tuổi';
  }
  final now = DateTime.now();
  var years = now.year - dateOfBirth.year;
  final hasBirthdayPassed =
      now.month > dateOfBirth.month ||
      (now.month == dateOfBirth.month && now.day >= dateOfBirth.day);
  if (!hasBirthdayPassed) {
    years -= 1;
  }

  if (years <= 0) {
    final months =
        (now.year - dateOfBirth.year) * 12 + now.month - dateOfBirth.month;
    return '${months.clamp(1, 11)} tháng tuổi';
  }

  return '$years tuổi';
}

String _petHealthLabel(String healthStatus) {
  switch (healthStatus) {
    case 'needs_vaccine':
      return 'Cần tiêm';
    case 'monitoring':
      return 'Theo dõi';
    case 'chronic':
      return 'Bệnh mạn';
    case 'recovery':
      return 'Hồi phục';
    case 'healthy':
    case 'good':
      return 'Khỏe mạnh';
    default:
      return 'Theo dõi';
  }
}

Color _petStatusColor(BuildContext context, String healthStatus) {
  switch (healthStatus) {
    case 'needs_vaccine':
      return AppColors.primary500;
    case 'healthy':
    case 'good':
      return AppColors.secondary500;
    case 'chronic':
      return Theme.of(context).colorScheme.error;
    default:
      return AppColors.label;
  }
}

String _petSyncErrorMessage(Object error) {
  return 'Không thể đồng bộ hồ sơ thú cưng. Vui lòng thử lại.';
}
