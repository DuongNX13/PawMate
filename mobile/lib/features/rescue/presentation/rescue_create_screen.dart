import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/media/image_picker_service.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../../../core/widgets/pawmate_fixed_cta_bar.dart';
import '../../../core/widgets/pawmate_page_scaffold.dart';
import '../../../core/widgets/pawmate_roomy_text.dart';
import '../../../core/widgets/pawmate_text_field.dart';
import '../../../core/widgets/pawmate_top_bar.dart';
import '../../../core/widgets/scroll_to_top.dart';
import '../../preferences/application/preference_providers.dart';
import '../../preferences/application/privacy_surface_policy.dart';
import '../application/rescue_create_provider.dart';
import '../domain/rescue_draft_models.dart';
import 'rescue_location_picker_sheet.dart';

/// Enough lines for the longest name the field accepts at 200% text.
const _nameLines = 8;

/// The breed field takes 100 characters. With as many lines as that, none of
/// them can be hidden, however wide the letters are.
const _breedLines = 100;

class RescueCreateScreen extends ConsumerStatefulWidget {
  const RescueCreateScreen({super.key});

  @override
  ConsumerState<RescueCreateScreen> createState() => _RescueCreateScreenState();
}

class _RescueCreateScreenState extends ConsumerState<RescueCreateScreen> {
  late final TextEditingController _nameController;
  late final TextEditingController _breedController;

  @override
  void initState() {
    super.initState();
    final draft = ref.read(rescueCreateProvider).draft;
    _nameController = TextEditingController(text: draft.petName)
      ..addListener(
        () => ref
            .read(rescueCreateProvider.notifier)
            .setPetName(_nameController.text),
      );
    _breedController = TextEditingController(text: draft.breedOrColor)
      ..addListener(
        () => ref
            .read(rescueCreateProvider.notifier)
            .setBreedOrColor(_breedController.text),
      );
    _restoreUnfinishedReport();
  }

  Future<void> _restoreUnfinishedReport() async {
    await ref.read(rescueCreateProvider.notifier).restoreUnfinishedReport();
    if (!mounted) return;
    // Setting one field makes its listener write back only that field.
    final draft = ref.read(rescueCreateProvider).draft;
    if (_nameController.text != draft.petName) {
      _nameController.text = draft.petName;
    }
    if (_breedController.text != draft.breedOrColor) {
      _breedController.text = draft.breedOrColor;
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    _breedController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final usesExpandedTextLayout =
        MediaQuery.textScalerOf(context).scale(1) >
        AppControlSize.compactButtonMaxTextScale;
    final state = ref.watch(rescueCreateProvider);
    final notifier = ref.read(rescueCreateProvider.notifier);
    final privacyState = ref.watch(privacyDefaultsProvider);
    final privacyDefaults =
        privacyState.value ??
        ref.read(privacyDefaultsProvider.notifier).lastSuccessful;
    final privacyPolicy = privacyDefaults == null
        ? PrivacySurfacePolicy.defaultSafe
        : PrivacySurfacePolicy.fromDefaults(privacyDefaults);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) notifier.applyPrivacyPolicy(privacyPolicy);
    });
    final draft = state.draft;
    // Short on room, a long value wraps instead of scrolling out of sight. It
    // stays one line of text: Enter still moves on and newlines are dropped.
    final wraps = needsRoomyText(context);

    return PawMatePageScaffold(
      topBar: PawMateTopBar(
        title: usesExpandedTextLayout ? 'Tạo tin' : 'Tạo tin báo mất',
        semanticTitle: 'Tạo tin báo mất',
        showBackButton: true,
        centerTitle: true,
        onBack: () => context.pop(),
      ),
      fixedCtaBar: PawMateFixedCtaBar(
        key: const Key('rescue-create-continue-cta'),
        primaryAction: PawMateAction(
          label: 'Tiếp tục',
          onPressed: state.isBusy
              ? null
              : () async {
                  final saved = await notifier.continueToDetails();
                  if (!context.mounted) return;
                  if (saved) {
                    context.push('/rescue/create/details');
                  } else {
                    scrollPageToTop(context);
                  }
                },
          isLoading: state.isBusy,
          trailingIcon: Icons.arrow_forward_rounded,
          semanticLabel: 'Tiếp tục sang thông tin chi tiết',
        ),
      ),
      body: ListView(
        key: const Key('rescue-create-form'),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        padding: const EdgeInsets.fromLTRB(
          AppSpacing.s16,
          0,
          AppSpacing.s16,
          AppSpacing.s32,
        ),
        children: [
          if (state.errorMessage != null) ...[
            _FormError(message: state.errorMessage!),
            const SizedBox(height: AppSpacing.s16),
          ],
          _MediaSection(
            media: draft.media,
            onAdd: () => _showMediaPicker(context, notifier),
            onRemove: notifier.removeMedia,
          ),
          const SizedBox(height: AppSpacing.s32),
          PawMateTextField(
            key: const Key('rescue-create-pet-name-field'),
            label: 'Tên thú cưng',
            controller: _nameController,
            hintText: 'VD: Mochi',
            isRequired: true,
            showRequiredIndicator: false,
            textInputAction: TextInputAction.next,
            keyboardType: TextInputType.text,
            maxLines: wraps ? _nameLines : 1,
            minLines: wraps ? 1 : null,
            inputFormatters: [FilteringTextInputFormatter.singleLineFormatter],
            maxLength: 50,
            counterText: '',
            contentPadding: const EdgeInsets.symmetric(
              horizontal: AppSpacing.s16,
              vertical: AppSpacing.s16,
            ),
          ),
          const SizedBox(height: 20),
          Text('Loài', style: AppTextStyles.label()),
          const SizedBox(height: AppSpacing.s8),
          _SpeciesSelector(
            value: draft.species,
            onChanged: notifier.setSpecies,
          ),
          const SizedBox(height: 20),
          ListenableBuilder(
            listenable: _breedController,
            builder: (context, field) => InputDecorationTheme(
              data: InputDecorationTheme.of(context).copyWith(
                // Large text needs a second line for the example value. A
                // hidden hint still takes room, so give it one line once
                // something is typed.
                hintMaxLines: _breedController.text.isNotEmpty
                    ? 1
                    : MediaQuery.textScalerOf(context).scale(1) > 1
                    ? 3
                    : null,
              ),
              child: field!,
            ),
            child: PawMateTextField(
              key: const Key('rescue-create-breed-field'),
              label: 'Giống / màu lông',
              controller: _breedController,
              hintText: 'VD: Poodle, trắng kem',
              isRequired: true,
              showRequiredIndicator: false,
              textInputAction: TextInputAction.done,
              keyboardType: TextInputType.text,
              maxLines: wraps ? _breedLines : 1,
              minLines: wraps ? 1 : null,
              inputFormatters: [
                FilteringTextInputFormatter.singleLineFormatter,
              ],
              maxLength: 100,
              counterText: '',
              contentPadding: const EdgeInsets.symmetric(
                horizontal: AppSpacing.s16,
                vertical: AppSpacing.s16,
              ),
            ),
          ),
          const SizedBox(height: 20),
          Text('Khu vực mất', style: AppTextStyles.label()),
          const SizedBox(height: AppSpacing.s8),
          _LocationCard(
            location: draft.exactLocation,
            onTap: () => _pickLocation(context, notifier),
          ),
          const SizedBox(height: AppSpacing.s24),
          _LostAtField(
            value: draft.lostAt,
            onTap: () => _pickLostAt(context, notifier),
          ),
          const SizedBox(height: AppSpacing.s16),
          _PrivacyDefaultsNotice(
            hideHouseNumber: state.hideHouseNumber,
            isFallback: privacyDefaults == null,
          ),
        ],
      ),
    );
  }

  Future<void> _pickLostAt(
    BuildContext context,
    RescueCreateNotifier notifier,
  ) async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      firstDate: DateTime(now.year - 10),
      lastDate: now,
      initialDate: notifier.draft.lostAt ?? now,
      builder: (context, child) => Theme(
        data: Theme.of(context).copyWith(
          colorScheme: Theme.of(
            context,
          ).colorScheme.copyWith(primary: AppColors.deepGreen),
        ),
        child: child!,
      ),
    );
    if (!context.mounted || picked == null) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(
        notifier.draft.lostAt ?? DateTime.now(),
      ),
    );
    if (!context.mounted || time == null) return;
    notifier.setLostAt(
      DateTime(picked.year, picked.month, picked.day, time.hour, time.minute),
    );
  }

  Future<void> _showMediaPicker(
    BuildContext context,
    RescueCreateNotifier notifier,
  ) async {
    final choice = await showModalBottomSheet<bool>(
      context: context,
      backgroundColor: AppColors.surface,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Material(
              type: MaterialType.transparency,
              child: ListTile(
                leading: const Icon(Icons.photo_library_outlined),
                title: const Text('Chọn ảnh'),
                onTap: () => Navigator.pop(context, false),
              ),
            ),
            Material(
              type: MaterialType.transparency,
              child: ListTile(
                leading: const Icon(Icons.video_library_outlined),
                title: const Text('Chọn video MP4'),
                onTap: () => Navigator.pop(context, true),
              ),
            ),
          ],
        ),
      ),
    );
    if (!context.mounted) return;
    final picker = ref.read(imagePickerProvider);
    if (choice == true) {
      await notifier.pickVideo(picker);
    } else if (choice == false) {
      await notifier.pickMedia(picker);
    }
  }

  Future<void> _pickLocation(
    BuildContext context,
    RescueCreateNotifier notifier,
  ) async {
    final location = await showModalBottomSheet<RescueDraftLocation>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: AppColors.background,
      builder: (context) => RescueLocationPickerSheet(
        initialLocation: notifier.draft.exactLocation,
      ),
    );
    if (mounted && location != null) notifier.setLocation(location);
  }
}

class _PrivacyDefaultsNotice extends StatelessWidget {
  const _PrivacyDefaultsNotice({
    required this.hideHouseNumber,
    required this.isFallback,
  });

  final bool hideHouseNumber;
  final bool isFallback;

  @override
  Widget build(BuildContext context) => Semantics(
    container: true,
    liveRegion: isFallback,
    label:
        'Quyền riêng tư đang áp dụng. Vị trí chính xác chỉ lưu riêng cho chủ tin. Cộng đồng chỉ thấy khu vực ước tính. Ảnh và video luôn được loại bỏ metadata vị trí.',
    child: ExcludeSemantics(
      child: Container(
        key: const Key('rescue-create-privacy-defaults'),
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
              Icons.shield_outlined,
              color: AppColors.deepGreen,
              size: 20,
            ),
            const SizedBox(width: AppSpacing.s8),
            Expanded(
              child: Text(
                '${hideHouseNumber ? 'Ưu tiên ẩn số nhà trong bản xem trước.' : 'Địa chỉ gợi nhớ chỉ được lưu ở vùng riêng tư của chủ tin.'} '
                'Cộng đồng luôn chỉ thấy khu vực ước tính. '
                'Metadata vị trí trong ảnh/video luôn được loại bỏ.'
                '${isFallback ? ' Đang dùng mức bảo vệ an toàn trong lúc tải cài đặt.' : ''}',
                style: AppTextStyles.caption(color: AppColors.textSecondary),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class _MediaSection extends StatelessWidget {
  const _MediaSection({
    required this.media,
    required this.onAdd,
    required this.onRemove,
  });

  final List<RescueDraftMedia> media;
  final VoidCallback onAdd;
  final ValueChanged<RescueDraftMedia> onRemove;

  @override
  Widget build(BuildContext context) {
    final canAdd = media.length < RescueMediaPolicy.maxItems;
    return Semantics(
      container: true,
      label:
          'Ảnh hoặc video, ${media.length} trên ${RescueMediaPolicy.maxItems} tệp',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(child: Text('Ảnh/Video', style: AppTextStyles.h4())),
              PawMateButton(
                label: 'Tải lên',
                onPressed: canAdd ? onAdd : null,
                leadingIcon: Icons.add_a_photo_outlined,
                fullWidth: false,
                compact: true,
                semanticLabel: canAdd
                    ? 'Tải ảnh hoặc video lên'
                    : 'Đã đủ 5 ảnh hoặc video',
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.s4),
          SizedBox(
            height: 112,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: media.length + (canAdd ? 1 : 0),
              separatorBuilder: (_, _) => const SizedBox(width: AppSpacing.s12),
              itemBuilder: (context, index) {
                if (index == media.length) {
                  return _AddMediaTile(onTap: onAdd);
                }
                final item = media[index];
                return _MediaPreviewTile(
                  key: ValueKey('rescue-create-media-preview-$index'),
                  media: item,
                  onRemove: () => onRemove(item),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _AddMediaTile extends StatelessWidget {
  const _AddMediaTile({required this.onTap});

  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final iconOnly = MediaQuery.textScalerOf(context).scale(1) > 1.3;
    return Semantics(
      button: true,
      label: 'Thêm ảnh hoặc video',
      onTap: onTap,
      child: Material(
        key: const Key('rescue-create-media-upload'),
        color: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          side: const BorderSide(color: AppColors.border),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          child: SizedBox.square(
            dimension: 112,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(
                  Icons.photo_library_outlined,
                  color: AppColors.brown,
                  size: 28,
                ),
                if (!iconOnly) ...[
                  const SizedBox(height: AppSpacing.s8),
                  Text('Ảnh/Video', style: AppTextStyles.caption()),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _MediaPreviewTile extends StatelessWidget {
  const _MediaPreviewTile({
    super.key,
    required this.media,
    required this.onRemove,
  });

  final RescueDraftMedia media;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final embeddedRemoveControl = media.path.startsWith('asset:');
    return SizedBox.square(
      dimension: 112,
      child: Stack(
        fit: StackFit.expand,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(AppRadius.lg),
            child: media.mimeType == 'video/mp4'
                ? const ColoredBox(
                    color: AppColors.surfaceContainer,
                    child: Icon(
                      Icons.play_circle_outline_rounded,
                      color: AppColors.deepGreen,
                      size: 42,
                    ),
                  )
                : _DraftImage(path: media.path),
          ),
          Positioned(
            right: 0,
            top: 0,
            child: Semantics(
              button: true,
              label: 'Xóa ảnh hoặc video',
              onTap: onRemove,
              child: ExcludeSemantics(
                child: SizedBox.square(
                  dimension: AppControlSize.minTouchTarget,
                  child: Material(
                    color: Colors.transparent,
                    child: InkWell(
                      onTap: onRemove,
                      borderRadius: BorderRadius.circular(AppRadius.pill),
                      child: embeddedRemoveControl
                          ? const SizedBox.expand()
                          : Align(
                              alignment: Alignment.topRight,
                              child: Container(
                                width: 30,
                                height: 30,
                                decoration: const BoxDecoration(
                                  color: AppColors.scrim,
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(
                                  Icons.close_rounded,
                                  color: AppColors.white,
                                  size: 18,
                                ),
                              ),
                            ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DraftImage extends StatelessWidget {
  const _DraftImage({required this.path});

  final String path;

  @override
  Widget build(BuildContext context) {
    Widget fallback(BuildContext context, Object error, StackTrace? stack) =>
        const ColoredBox(
          color: AppColors.surfaceContainer,
          child: Icon(
            Icons.broken_image_outlined,
            color: AppColors.deepGreen,
            size: 36,
          ),
        );
    final image = path.startsWith('asset:')
        ? Image.asset(
            path.substring('asset:'.length),
            fit: BoxFit.cover,
            errorBuilder: fallback,
          )
        : Image.file(File(path), fit: BoxFit.cover, errorBuilder: fallback);
    return image;
  }
}

class _FormError extends StatelessWidget {
  const _FormError({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      padding: const EdgeInsets.all(AppSpacing.s12),
      decoration: BoxDecoration(
        color: AppColors.errorSoft,
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.info_outline, color: AppColors.error),
          const SizedBox(width: AppSpacing.s8),
          Expanded(
            child: Text(
              message,
              style: AppTextStyles.body(color: AppColors.error),
            ),
          ),
        ],
      ),
    ),
  );
}

class _SpeciesSelector extends StatelessWidget {
  const _SpeciesSelector({required this.value, required this.onChanged});

  final RescueDraftSpecies value;
  final ValueChanged<RescueDraftSpecies> onChanged;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      const species = RescueDraftSpecies.values;
      final free = constraints.maxWidth - AppSpacing.s8 * (species.length - 1);
      // The chosen pill is twice as wide as the others. On a narrow phone or
      // with large text a single share can be too small for its name, so the
      // pills then take equal widths and move to a new line when they must.
      if (needsRoomyText(context) &&
          free / (species.length + 1) < _widestOption(context)) {
        final equalWidth = (free / species.length).floorToDouble();
        return Wrap(
          spacing: AppSpacing.s8,
          runSpacing: AppSpacing.s8,
          children: [
            for (final item in species)
              ConstrainedBox(
                constraints: BoxConstraints(minWidth: equalWidth),
                child: _option(item),
              ),
          ],
        );
      }
      return Row(
        children: [
          for (var index = 0; index < species.length; index++) ...[
            if (index > 0) const SizedBox(width: AppSpacing.s8),
            Expanded(
              flex: value == species[index] ? 2 : 1,
              child: _option(species[index]),
            ),
          ],
        ],
      );
    },
  );

  Widget _option(RescueDraftSpecies species) => _SpeciesOption(
    species: species,
    selected: value == species,
    onTap: () => onChanged(species),
  );

  /// The width of the icon, the gap and the longest name, plus air around them.
  double _widestOption(BuildContext context) =>
      RescueDraftSpecies.values
          .map(
            (species) =>
                singleLineWidth(context, species.label, AppTextStyles.label()),
          )
          .reduce(math.max) +
      _SpeciesOption.iconSize +
      AppSpacing.s8 * 2;
}

class _SpeciesOption extends StatelessWidget {
  const _SpeciesOption({
    required this.species,
    required this.selected,
    required this.onTap,
  });

  static const double iconSize = 20;

  final RescueDraftSpecies species;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    selected: selected,
    button: true,
    label: species.label,
    onTap: onTap,
    child: Material(
      color: selected ? AppColors.deepGreen : AppColors.surface,
      shape: StadiumBorder(
        side: BorderSide(
          color: selected ? AppColors.deepGreen : AppColors.border,
        ),
      ),
      child: InkWell(
        onTap: onTap,
        customBorder: const StadiumBorder(),
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            minHeight: AppControlSize.minTouchTarget,
          ),
          child: Padding(
            // Only felt when the pill takes the width of its own label.
            padding: EdgeInsets.symmetric(
              horizontal: needsRoomyText(context) ? AppSpacing.s4 : 0,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.pets_rounded,
                  size: iconSize,
                  color: selected ? AppColors.white : AppColors.deepGreen,
                ),
                const SizedBox(width: AppSpacing.s8),
                Flexible(
                  child: Text(
                    species.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AppTextStyles.label(
                      color: selected ? AppColors.white : AppColors.brown,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

class _LocationCard extends StatelessWidget {
  const _LocationCard({required this.location, required this.onTap});

  static const double _aspectRatio = 356 / 159;
  static const double _pillMaxWidth = 300;

  final RescueDraftLocation? location;
  final VoidCallback onTap;

  String get _address =>
      location?.formattedAddress?.trim() ?? 'Đã chọn khu vực';

  /// Whether the pill's two lines cannot hold the address. With large text
  /// it can also be taller than the map, and on a narrow phone it can be cut.
  bool _outgrowsPill(BuildContext context, double cardWidth) {
    if (location == null || !needsRoomyText(context)) return false;
    return MediaQuery.textScalerOf(context).scale(1) > 1 ||
        exceedsLines(
          context,
          _address,
          AppTextStyles.buttonCompact(),
          maxLines: 2,
          maxWidth: math.min(_pillMaxWidth, cardWidth) - AppSpacing.s16 * 2,
        );
  }

  Widget _mapWithPill(BuildContext context, double cardWidth) {
    final grows = _outgrowsPill(context, cardWidth);
    final map = Image.asset(
      'assets/images/rescue/p2_02_map.png',
      fit: BoxFit.cover,
    );
    final pill = location == null
        ? null
        : Align(
            alignment: const Alignment(0, 0.65),
            child: Container(
              constraints: const BoxConstraints(
                minHeight: AppControlSize.compactButtonVisualHeight,
                maxWidth: _pillMaxWidth,
              ),
              margin: grows
                  ? const EdgeInsets.symmetric(vertical: AppSpacing.s8)
                  : null,
              padding: EdgeInsets.symmetric(
                horizontal: AppSpacing.s16,
                vertical: grows ? AppSpacing.s8 : 0,
              ),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(
                  grows ? AppRadius.lg : AppRadius.pill,
                ),
              ),
              alignment: Alignment.center,
              child: Text(
                _address,
                maxLines: grows ? null : 2,
                overflow: grows ? null : TextOverflow.ellipsis,
                style: AppTextStyles.buttonCompact(color: AppColors.deepGreen),
              ),
            ),
          );

    if (!grows) {
      return AspectRatio(
        aspectRatio: _aspectRatio,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(AppRadius.lg),
          child: Stack(fit: StackFit.expand, children: [map, ?pill]),
        ),
      );
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppRadius.lg),
      child: Stack(
        children: [
          Positioned.fill(child: map),
          ConstrainedBox(
            constraints: BoxConstraints(minHeight: cardWidth / _aspectRatio),
            child: pill,
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      excludeSemantics: true,
      label: location == null
          ? 'Chọn khu vực mất trên bản đồ'
          : 'Đã chọn ${location!.formattedAddress ?? 'khu vực mất'}, chạm để thay đổi',
      onTap: onTap,
      child: Material(
        key: const Key('rescue-create-location-card'),
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppRadius.lg),
          // Measured in here, under the Material that styles the address.
          child: LayoutBuilder(
            builder: (context, constraints) =>
                _mapWithPill(context, constraints.maxWidth),
          ),
        ),
      ),
    );
  }
}

class _LostAtField extends StatelessWidget {
  const _LostAtField({required this.value, required this.onTap});

  final DateTime? value;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    key: const Key('rescue-create-lost-at-field'),
    onTap: onTap,
    borderRadius: BorderRadius.circular(AppRadius.md),
    child: InputDecorator(
      decoration: const InputDecoration(labelText: 'Thời gian thất lạc *'),
      child: Row(
        children: [
          const Icon(Icons.schedule_outlined, color: AppColors.deepGreen),
          const SizedBox(width: AppSpacing.s8),
          Expanded(
            child: Text(
              value == null ? 'Chọn giờ và ngày' : _formatDateTime(value!),
              style: AppTextStyles.field(
                color: value == null
                    ? AppColors.textMuted
                    : AppColors.textPrimary,
              ),
            ),
          ),
          const Icon(Icons.edit_calendar_outlined, color: AppColors.brown),
        ],
      ),
    ),
  );
}

String _formatDateTime(DateTime value) {
  String two(int value) => value.toString().padLeft(2, '0');
  return '${two(value.hour)}:${two(value.minute)} ${two(value.day)}/${two(value.month)}/${value.year}';
}
