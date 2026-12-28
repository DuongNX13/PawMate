import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_adaptive.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../../../core/widgets/pawmate_chip.dart';
import '../../../core/widgets/pawmate_roomy_text.dart';
import '../application/rescue_map_provider.dart';
import '../domain/rescue_case_models.dart';
import '../domain/rescue_map_models.dart';
import 'rescue_map_canvas.dart';

class RescueMapScreen extends ConsumerStatefulWidget {
  const RescueMapScreen({super.key});

  @override
  ConsumerState<RescueMapScreen> createState() => _RescueMapScreenState();
}

class _RescueMapScreenState extends ConsumerState<RescueMapScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) ref.read(rescueMapProvider.notifier).initialize();
    });
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(rescueMapProvider);
    final notifier = ref.read(rescueMapProvider.notifier);
    final canvasBuilder = ref.watch(rescueMapCanvasBuilderProvider);

    final needsLocation = _needsLocationMessage(state.locationStatus);

    final header = _RescueMapHeader(
      onBack: () => context.pop(),
      itemCount: state.items.length,
    );
    final filterStrip = _RescueFilterStrip(
      filters: state.filters,
      onClear: () => notifier.applyFilters(const RescueMapFilters()),
      onStatus: notifier.selectStatus,
      onSpecies: notifier.selectSpecies,
      onTime: notifier.selectTime,
    );
    final locationBanner = needsLocation
        ? _LocationFallbackBanner(
            status: state.locationStatus,
            onRetry: notifier.retryLocation,
          )
        : null;
    final locationButton = needsLocation
        ? null
        : _MapToolButton(
            key: const Key('rescue-map-current-location-button'),
            icon: Icons.my_location_rounded,
            semanticLabel: 'Dùng vị trí hiện tại',
            onTap: notifier.retryLocation,
          );
    final layersButton = _MapToolButton(
      key: const Key('rescue-map-layers-button'),
      icon: Icons.layers_rounded,
      semanticLabel: 'Xem lớp bản đồ',
      onTap: () => _showMapLayers(context),
    );
    final sheet = _RescueMapBottomSheet(
      state: state,
      onRetry: () => notifier.refresh(),
      onRetryMap: notifier.retryMap,
      onReportLost: () => context.go('/rescue/create'),
      onClearFilters: () => notifier.applyFilters(const RescueMapFilters()),
      onViewAll: () => notifier.applyFilters(const RescueMapFilters()),
      onOpenCase: (item) =>
          context.go('/rescue/${Uri.encodeComponent(item.caseId)}'),
      onClearSelection: notifier.clearSelection,
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Stack(
          children: [
            Positioned.fill(
              child: _RescueMapSurface(
                state: state,
                builder: canvasBuilder,
                onMarkerTap: notifier.selectCase,
                onMapUnavailable: notifier.markMapUnavailable,
              ),
            ),
            if (needsRoomyText(context))
              Positioned.fill(
                child: _StackedOverlays(
                  header: header,
                  filterStrip: filterStrip,
                  locationBanner: locationBanner,
                  locationButton: locationButton,
                  layersButton: layersButton,
                  sheet: sheet,
                ),
              )
            else ...[
              Positioned(
                left: AppSpacing.s12,
                right: AppSpacing.s12,
                top: AppSpacing.s8,
                child: header,
              ),
              Positioned(
                left: AppSpacing.s12,
                right: AppSpacing.s12,
                top: _filterStripTop,
                child: filterStrip,
              ),
              if (locationBanner != null)
                Positioned(
                  left: AppSpacing.s12,
                  // Reserve the floating-tools column so the banner's Retry
                  // target stays reachable as its text wraps at larger scales.
                  right: _bannerRightInset,
                  top: 136,
                  child: locationBanner,
                ),
              if (locationButton != null)
                Positioned(
                  right: AppSpacing.s16,
                  top: 150,
                  child: locationButton,
                ),
              Positioned(right: AppSpacing.s16, top: 210, child: layersButton),
              Positioned(left: 0, right: 0, bottom: 0, child: sheet),
            ],
          ],
        ),
      ),
    );
  }

  bool _needsLocationMessage(RescueLocationStatus status) =>
      status == RescueLocationStatus.permissionDenied ||
      status == RescueLocationStatus.serviceDisabled ||
      status == RescueLocationStatus.timeout ||
      status == RescueLocationStatus.error;

  Future<void> _showMapLayers(BuildContext context) async {
    await showPawMateAdaptiveDialog<void>(
      context: context,
      title: 'Lớp bản đồ',
      message:
          'Đang dùng bản đồ tiêu chuẩn. Vị trí ca cứu hộ được làm mờ theo bán kính riêng tư.',
      actions: const [
        PawMateAdaptiveAction<void>(label: 'Đã hiểu', isDefaultAction: true),
      ],
    );
  }
}

const _filterStripTop = 88.0;
const _bannerRightInset =
    AppSpacing.s16 + AppControlSize.minTouchTarget + AppSpacing.s12;

/// On a narrow phone or with large text the fixed offsets would put one
/// overlay on top of another, so here each one starts below the one before and
/// the sheet takes what is left.
class _StackedOverlays extends StatelessWidget {
  const _StackedOverlays({
    required this.header,
    required this.filterStrip,
    required this.locationBanner,
    required this.locationButton,
    required this.layersButton,
    required this.sheet,
  });

  final Widget header;
  final Widget filterStrip;
  final Widget? locationBanner;
  final Widget? locationButton;
  final Widget layersButton;
  final Widget sheet;

  /// Enough of the sheet to read and scroll when the controls above it are tall.
  static const _leastSheetSpace = 168.0;

  @override
  Widget build(BuildContext context) {
    final controls = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        ConstrainedBox(
          // The filter strip stays where it was while the title fits above it.
          constraints: const BoxConstraints(
            minHeight: _filterStripTop - AppSpacing.s8,
          ),
          child: Align(
            alignment: Alignment.topCenter,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.s12,
                0,
                AppSpacing.s12,
                AppSpacing.s8,
              ),
              child: header,
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s12),
          child: filterStrip,
        ),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s12),
                child: locationBanner,
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(right: AppSpacing.s16),
              child: Column(
                children: [
                  const SizedBox(height: 6),
                  locationButton ??
                      const SizedBox.square(
                        dimension: AppControlSize.minTouchTarget,
                      ),
                  const SizedBox(height: AppSpacing.s12),
                  layersButton,
                ],
              ),
            ),
          ],
        ),
      ],
    );

    return LayoutBuilder(
      builder: (context, constraints) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ConstrainedBox(
            constraints: BoxConstraints(
              maxHeight: math.max(0, constraints.maxHeight - _leastSheetSpace),
            ),
            // Scrolls only on very small screens with very large text. Taps and
            // drags between the controls still reach the map.
            child: SingleChildScrollView(
              key: const Key('rescue-map-controls-scroll'),
              hitTestBehavior: HitTestBehavior.deferToChild,
              padding: const EdgeInsets.only(
                top: AppSpacing.s8,
                bottom: AppSpacing.s4,
              ),
              child: controls,
            ),
          ),
          Expanded(
            child: Align(
              alignment: Alignment.bottomCenter,
              child: SizedBox(width: double.infinity, child: sheet),
            ),
          ),
        ],
      ),
    );
  }
}

class _RescueMapHeader extends StatelessWidget {
  const _RescueMapHeader({required this.onBack, required this.itemCount});

  final VoidCallback onBack;
  final int itemCount;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        IconButton(
          key: const Key('rescue-map-back-button'),
          tooltip: 'Quay lại',
          onPressed: onBack,
          icon: const Icon(Icons.arrow_back_rounded),
          color: AppColors.brown,
        ),
        const SizedBox(width: AppSpacing.s8),
        Expanded(
          child: Semantics(
            header: true,
            label: 'PawMate, Bản đồ cứu hộ, $itemCount khu vực ước tính',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'PawMate',
                  maxLines: 1,
                  style: AppTextStyles.h4(color: AppColors.deepGreen),
                ),
                Text(
                  'Bản đồ cứu hộ',
                  maxLines: needsRoomyText(context) ? null : 1,
                  overflow: needsRoomyText(context)
                      ? null
                      : TextOverflow.ellipsis,
                  style: AppTextStyles.h4(color: AppColors.brown),
                ),
              ],
            ),
          ),
        ),
        Container(
          width: 40,
          height: 40,
          decoration: const BoxDecoration(
            color: AppColors.mint,
            shape: BoxShape.circle,
          ),
          alignment: Alignment.center,
          child: const Icon(Icons.pets_rounded, color: AppColors.deepGreen),
        ),
      ],
    );
  }
}

class _RescueFilterStrip extends StatelessWidget {
  const _RescueFilterStrip({
    required this.filters,
    required this.onClear,
    required this.onStatus,
    required this.onSpecies,
    required this.onTime,
  });

  final RescueMapFilters filters;
  final VoidCallback onClear;
  final ValueChanged<RescueCaseStatus?> onStatus;
  final ValueChanged<RescueSpecies?> onSpecies;
  final ValueChanged<RescueTimeFilter> onTime;

  @override
  Widget build(BuildContext context) {
    final chips = <Widget>[
      PawMateChip(
        key: const Key('rescue-map-filter-all'),
        label: 'Tất cả',
        selected:
            filters.status == null &&
            filters.species == null &&
            filters.time == RescueTimeFilter.all,
        onPressed: onClear,
        semanticLabel: 'Xóa bộ lọc',
      ),
      PawMateChip(
        key: const Key('rescue-map-filter-missing'),
        label: 'Chưa thấy',
        selected: filters.status == RescueCaseStatus.missing,
        onPressed: () => onStatus(
          filters.status == RescueCaseStatus.missing
              ? null
              : RescueCaseStatus.missing,
        ),
      ),
      PawMateChip(
        key: const Key('rescue-map-filter-found'),
        label: 'Đã thấy',
        selected: filters.status == RescueCaseStatus.found,
        onPressed: () => onStatus(
          filters.status == RescueCaseStatus.found
              ? null
              : RescueCaseStatus.found,
        ),
      ),
      PawMateChip(
        key: const Key('rescue-map-filter-dogs'),
        label: 'Chó',
        selected: filters.species == RescueSpecies.dog,
        onPressed: () => onSpecies(
          filters.species == RescueSpecies.dog ? null : RescueSpecies.dog,
        ),
      ),
      PawMateChip(
        key: const Key('rescue-map-filter-cats'),
        label: 'Mèo',
        selected: filters.species == RescueSpecies.cat,
        onPressed: () => onSpecies(
          filters.species == RescueSpecies.cat ? null : RescueSpecies.cat,
        ),
      ),
      PawMateChip(
        key: const Key('rescue-map-filter-24h'),
        label: '24 giờ',
        selected: filters.time == RescueTimeFilter.last24Hours,
        onPressed: () => onTime(
          filters.time == RescueTimeFilter.last24Hours
              ? RescueTimeFilter.all
              : RescueTimeFilter.last24Hours,
        ),
      ),
      PawMateChip(
        key: const Key('rescue-map-filter-7d'),
        label: '7 ngày',
        selected: filters.time == RescueTimeFilter.last7Days,
        onPressed: () => onTime(
          filters.time == RescueTimeFilter.last7Days
              ? RescueTimeFilter.all
              : RescueTimeFilter.last7Days,
        ),
      ),
    ];

    return Semantics(
      container: true,
      label: 'Bộ lọc bản đồ: ${filters.semanticsLabel}',
      // Figma v0.34 P2-05: chips sit in a rounded translucent tray.
      child: Container(
        key: const Key('rescue-map-filter-tray'),
        padding: const EdgeInsets.all(AppSpacing.s4),
        decoration: BoxDecoration(
          // Opaque so map tiles cannot drop chip text contrast (A11Y-001).
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          boxShadow: AppShadows.soft,
        ),
        child: SizedBox(
          height: AppControlSize.minTouchTarget,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(AppRadius.pill),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (var index = 0; index < chips.length; index++) ...[
                    if (index > 0) const SizedBox(width: AppSpacing.s8),
                    chips[index],
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _LocationFallbackBanner extends StatelessWidget {
  const _LocationFallbackBanner({required this.status, required this.onRetry});

  final RescueLocationStatus status;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final roomy = needsRoomyText(context);
    final copy = switch (status) {
      RescueLocationStatus.permissionDenied => (
        'Chưa có quyền vị trí',
        'Danh sách công khai vẫn dùng được theo thời gian.',
      ),
      RescueLocationStatus.serviceDisabled => (
        'Thiết bị đang tắt định vị',
        'Bật định vị để sắp xếp khu vực gần bạn.',
      ),
      RescueLocationStatus.timeout => (
        'Vị trí phản hồi chậm',
        'Đang dùng danh sách công khai gần đây.',
      ),
      _ => (
        'Không xác định được vị trí',
        'Bạn vẫn có thể xem danh sách và mở bài đăng.',
      ),
    };
    return Semantics(
      container: true,
      liveRegion: true,
      label: '${copy.$1}. ${copy.$2}',
      child: Material(
        color: AppColors.surface.withValues(alpha: 0.97),
        borderRadius: BorderRadius.circular(AppRadius.md),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(
            AppSpacing.s12,
            AppSpacing.s8,
            AppSpacing.s8,
            AppSpacing.s8,
          ),
          child: Row(
            children: [
              const Icon(
                Icons.location_disabled_outlined,
                color: AppColors.brown,
                size: 20,
              ),
              const SizedBox(width: AppSpacing.s8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(copy.$1, style: AppTextStyles.captionStrong()),
                    Text(
                      copy.$2,
                      maxLines: roomy ? null : 2,
                      overflow: roomy ? null : TextOverflow.ellipsis,
                      style: AppTextStyles.caption(color: AppColors.textMuted),
                    ),
                  ],
                ),
              ),
              IconButton(
                key: const Key('rescue-map-location-retry'),
                tooltip: 'Thử lại vị trí',
                onPressed: onRetry,
                icon: const Icon(Icons.refresh_rounded),
                color: AppColors.deepGreen,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MapToolButton extends StatelessWidget {
  const _MapToolButton({
    super.key,
    required this.icon,
    required this.semanticLabel,
    required this.onTap,
  });

  final IconData icon;
  final String semanticLabel;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: semanticLabel,
      onTap: onTap,
      child: Material(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.md),
        elevation: AppElevation.floating,
        child: IconButton(
          tooltip: semanticLabel,
          onPressed: onTap,
          icon: Icon(icon, color: AppColors.deepGreen),
        ),
      ),
    );
  }
}

class _RescueMapSurface extends StatelessWidget {
  const _RescueMapSurface({
    required this.state,
    required this.builder,
    required this.onMarkerTap,
    required this.onMapUnavailable,
  });

  final RescueMapState state;
  final RescueMapCanvasBuilder builder;
  final ValueChanged<String> onMarkerTap;
  final ValueChanged<Object> onMapUnavailable;

  @override
  Widget build(BuildContext context) {
    final center = state.center;
    return Stack(
      fit: StackFit.expand,
      children: [
        if (state.mapUnavailable)
          const _MapUnavailableSurface()
        else if (center != null)
          KeyedSubtree(
            key: ValueKey(state.mapReloadToken),
            child: builder(center, state.items, onMarkerTap, onMapUnavailable),
          )
        else
          const _MapLoadingSurface(),
        if (state.status == RescueMapLoadStatus.loading)
          ColoredBox(
            color: AppColors.surface.withValues(alpha: 0.18),
            child: const Center(child: CircularProgressIndicator()),
          ),
      ],
    );
  }
}

class _MapLoadingSurface extends StatelessWidget {
  const _MapLoadingSurface();

  @override
  Widget build(BuildContext context) {
    return const DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [AppColors.lightBeige, AppColors.surfaceContainer],
        ),
      ),
      child: Center(child: CircularProgressIndicator()),
    );
  }
}

class _MapUnavailableSurface extends StatelessWidget {
  const _MapUnavailableSurface();

  @override
  Widget build(BuildContext context) {
    return const DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [AppColors.lightBeige, AppColors.surfaceContainer],
        ),
      ),
      child: Center(
        child: Icon(Icons.map_outlined, size: 48, color: AppColors.deepGreen),
      ),
    );
  }
}

class _RescueMapBottomSheet extends StatelessWidget {
  const _RescueMapBottomSheet({
    required this.state,
    required this.onRetry,
    required this.onRetryMap,
    required this.onReportLost,
    required this.onClearFilters,
    required this.onViewAll,
    required this.onOpenCase,
    required this.onClearSelection,
  });

  final RescueMapState state;
  final VoidCallback onRetry;
  final VoidCallback onRetryMap;
  final VoidCallback onReportLost;
  final VoidCallback onClearFilters;
  final VoidCallback onViewAll;
  final ValueChanged<RescueCaseSummary> onOpenCase;
  final VoidCallback onClearSelection;

  @override
  Widget build(BuildContext context) {
    final viewportHeight = MediaQuery.sizeOf(context).height;
    final sheetHeight = viewportHeight * (viewportHeight < 700 ? 0.48 : 0.415);
    final selected = state.selectedCase;
    final displayItems = selected == null
        ? state.items
        : [
            selected,
            ...state.items.where((item) => item.caseId != selected.caseId),
          ];

    // Figma v0.34 P2-05: inset white sheet with 24pt corners over the map.
    return Padding(
      padding: const EdgeInsets.fromLTRB(
        AppSpacing.s12,
        0,
        AppSpacing.s12,
        AppSpacing.s8,
      ),
      child: SizedBox(
        height: sheetHeight,
        child: Material(
          key: const Key('rescue-map-sheet'),
          color: AppColors.white,
          borderRadius: BorderRadius.circular(24),
          elevation: AppElevation.floating,
          shadowColor: AppColors.deepTeal.withValues(alpha: 0.3),
          clipBehavior: Clip.antiAlias,
          child: SingleChildScrollView(
            key: const Key('rescue-map-sheet-scroll'),
            padding: const EdgeInsets.fromLTRB(
              AppSpacing.s24,
              AppSpacing.s8,
              AppSpacing.s24,
              AppSpacing.s16,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (state.mapUnavailable) ...[
                  _MapSheetState(
                    key: const ValueKey('rescue-map-unavailable'),
                    title: 'Bản đồ đang tạm gián đoạn',
                    message:
                        'Bạn vẫn có thể xem các ca cứu hộ ở dạng danh sách công khai.',
                    actionLabel: 'Tải lại bản đồ',
                    onAction: onRetryMap,
                  ),
                  const SizedBox(height: AppSpacing.s12),
                ],
                if (state.status == RescueMapLoadStatus.error &&
                    state.items.isEmpty)
                  _MapSheetState(
                    key: const ValueKey('rescue-map-error'),
                    title: 'Chưa tải được ca cứu hộ',
                    message: state.message ?? 'Vui lòng thử lại sau.',
                    actionLabel: 'Thử lại',
                    onAction: onRetry,
                  )
                else if (state.status == RescueMapLoadStatus.empty)
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _MapSheetState(
                        key: const ValueKey('rescue-map-empty'),
                        title: 'Chưa có ca phù hợp',
                        message:
                            'Bạn có thể báo mất thú cưng để mọi người cùng tìm kiếm.',
                        actionLabel: 'Báo mất',
                        onAction: onReportLost,
                      ),
                      if (state.filters != const RescueMapFilters()) ...[
                        const SizedBox(height: AppSpacing.s8),
                        PawMateButton(
                          label: 'Xóa bộ lọc',
                          variant: PawMateButtonVariant.secondary,
                          compact: true,
                          onPressed: onClearFilters,
                        ),
                      ],
                    ],
                  )
                else ...[
                  LayoutBuilder(
                    builder: (context, constraints) {
                      final stackAction =
                          MediaQuery.textScalerOf(context).scale(1) > 1.3 ||
                          constraints.maxWidth < 320;
                      final title = Text(
                        selected == null
                            ? state.usesNearbyQuery
                                  ? 'Gần bạn nhất (${state.items.length})'
                                  : 'Mới cập nhật (${state.items.length})'
                            : 'Đang chọn ${selected.petName}',
                        style: AppTextStyles.h4(),
                      );
                      final action = TextButton(
                        key: Key(
                          selected == null
                              ? 'rescue-map-view-all'
                              : 'rescue-map-clear-selection',
                        ),
                        onPressed: selected == null
                            ? onViewAll
                            : onClearSelection,
                        child: const Text('Xem tất cả'),
                      );

                      return stackAction
                          ? Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                title,
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: action,
                                ),
                              ],
                            )
                          : Row(
                              crossAxisAlignment: CrossAxisAlignment.center,
                              children: [
                                Expanded(child: title),
                                action,
                              ],
                            );
                    },
                  ),
                  const SizedBox(height: AppSpacing.s12),
                  if (state.isStale && state.message != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: AppSpacing.s8),
                      child: Text(
                        'Đang hiển thị bản cập nhật trước: ${state.message}',
                        maxLines: needsRoomyText(context) ? null : 2,
                        overflow: needsRoomyText(context)
                            ? null
                            : TextOverflow.ellipsis,
                        style: AppTextStyles.caption(
                          color: AppColors.textMuted,
                        ),
                      ),
                    ),
                  for (final item in displayItems.take(5)) ...[
                    _RescueMarkerCard(
                      key: ValueKey('rescue-marker-card-${item.caseId}'),
                      item: item,
                      selected: item.caseId == state.selectedCaseId,
                      onOpen: () => onOpenCase(item),
                    ),
                    const SizedBox(height: AppSpacing.s12),
                  ],
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _MapSheetState extends StatelessWidget {
  const _MapSheetState({
    super.key,
    required this.title,
    required this.message,
    required this.actionLabel,
    required this.onAction,
  });

  final String title;
  final String message;
  final String actionLabel;
  final VoidCallback onAction;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(title, style: AppTextStyles.h4()),
        const SizedBox(height: AppSpacing.s4),
        Text(
          message,
          maxLines: needsRoomyText(context) ? null : 3,
          overflow: needsRoomyText(context) ? null : TextOverflow.ellipsis,
          style: AppTextStyles.body(color: AppColors.textMuted),
        ),
        const SizedBox(height: AppSpacing.s12),
        PawMateButton(label: actionLabel, compact: true, onPressed: onAction),
      ],
    );
  }
}

class _RescueMarkerCard extends StatelessWidget {
  const _RescueMarkerCard({
    super.key,
    required this.item,
    required this.selected,
    required this.onOpen,
  });

  final RescueCaseSummary item;
  final bool selected;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final distance = item.distanceMeters == null
        ? 'Khu vực ước tính'
        : '${(item.distanceMeters! / 1000).toStringAsFixed(1)} km';
    return LayoutBuilder(
      builder: (context, constraints) {
        final compact = MediaQuery.textScalerOf(context).scale(1) > 1.2;
        final roomy = needsRoomyText(context);
        final cardLines = roomy ? null : 1;
        final cardOverflow = roomy ? null : TextOverflow.ellipsis;
        final statusChip = Container(
          constraints: const BoxConstraints(minHeight: 28),
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.s8),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: AppColors.surfaceContainer,
            borderRadius: BorderRadius.circular(AppRadius.pill),
          ),
          child: Text(
            item.status.label,
            style: AppTextStyles.micro(color: AppColors.deepGreen),
          ),
        );
        final thumbnailSize = compact ? 64.0 : 80.0;
        // A word of the name wider than the room beside the photo would be
        // split there, so then the name gets a row above it.
        final nameAbove =
            roomy &&
            longestWordWidth(context, item.petName, AppTextStyles.cardTitle()) >
                constraints.maxWidth - AppSpacing.s12 * 3 - thumbnailSize;
        final name = Text(
          item.petName,
          maxLines: cardLines,
          overflow: cardOverflow,
          style: AppTextStyles.cardTitle(),
        );
        // The status moves under a name that would not fit beside it.
        final chipBelow =
            nameAbove ||
            compact ||
            (roomy &&
                singleLineWidth(
                      context,
                      item.petName,
                      AppTextStyles.cardTitle(),
                    ) >
                    constraints.maxWidth -
                        AppSpacing.s12 * 3 -
                        thumbnailSize -
                        AppSpacing.s4 -
                        singleLineWidth(
                          context,
                          item.status.label,
                          AppTextStyles.micro(),
                        ) -
                        AppSpacing.s8 * 2);
        final infoRow = Row(
          // Beside a name that wraps, the photo stays level with its start.
          crossAxisAlignment: roomy && chipBelow
              ? CrossAxisAlignment.start
              : CrossAxisAlignment.center,
          children: [
            _MarkerThumbnail(item: item, size: thumbnailSize),
            const SizedBox(width: AppSpacing.s12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (chipBelow) ...[
                    if (!nameAbove) ...[name, const SizedBox(height: 2)],
                    // Large text keeps its full-width status; otherwise the
                    // pill stays as wide as its word.
                    compact ? statusChip : IntrinsicWidth(child: statusChip),
                  ] else
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(child: name),
                        const SizedBox(width: AppSpacing.s4),
                        statusChip,
                      ],
                    ),
                  const SizedBox(height: 2),
                  Text(
                    '${item.species.label} • $distance',
                    maxLines: cardLines,
                    overflow: cardOverflow,
                    style: AppTextStyles.caption(),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${item.publicLocation.areaLabel} • khu vực ước tính',
                    maxLines: cardLines,
                    overflow: cardOverflow,
                    style: AppTextStyles.caption(color: AppColors.textMuted),
                  ),
                ],
              ),
            ),
          ],
        );
        return Semantics(
          container: true,
          button: true,
          selected: selected,
          label:
              '${item.petName}, ${item.species.label}, ${item.status.label}, ${item.publicLocation.areaLabel}, khu vực ước tính',
          child: Material(
            color: selected ? AppColors.surfaceContainer : AppColors.surface,
            // Figma v0.34 P2-05: outlined cards inside the white sheet.
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(AppRadius.lg),
              side: const BorderSide(
                color: AppColors.healthHeroSoft,
                width: 1.5,
              ),
            ),
            child: InkWell(
              key: ValueKey('rescue-marker-select-${item.caseId}'),
              onTap: onOpen,
              borderRadius: BorderRadius.circular(AppRadius.lg),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.s12,
                  vertical: 13,
                ),
                child: nameAbove
                    ? Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          name,
                          const SizedBox(height: AppSpacing.s8),
                          infoRow,
                        ],
                      )
                    : infoRow,
              ),
            ),
          ),
        );
      },
    );
  }
}

class _MarkerThumbnail extends StatelessWidget {
  const _MarkerThumbnail({required this.item, required this.size});

  final RescueCaseSummary item;
  final double size;

  @override
  Widget build(BuildContext context) {
    final placeholder = Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: AppColors.surfaceContainer,
        borderRadius: BorderRadius.circular(AppRadius.sm),
      ),
      alignment: Alignment.center,
      child: const Icon(Icons.pets_rounded, color: AppColors.deepGreen),
    );
    final image = item.primaryImage;
    if (image == null) return placeholder;
    if (image.publicUrl.scheme == 'asset') {
      return ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.sm),
        child: Image.asset(
          image.publicUrl.toString().substring('asset:'.length),
          width: size,
          height: size,
          fit: BoxFit.cover,
          semanticLabel: 'Ảnh minh họa ${item.petName}',
          errorBuilder: (_, _, _) => placeholder,
        ),
      );
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(AppRadius.sm),
      child: Image.network(
        image.publicUrl.toString(),
        width: size,
        height: size,
        fit: BoxFit.cover,
        semanticLabel: 'Ảnh minh họa ${item.petName}',
        errorBuilder: (_, _, _) => placeholder,
      ),
    );
  }
}
