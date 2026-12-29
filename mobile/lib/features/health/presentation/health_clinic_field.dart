import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/widgets/pawmate_roomy_text.dart';
import '../../vets/data/vet_api.dart';
import '../../vets/domain/vet_models.dart';

const _searchDelay = Duration(milliseconds: 350);
const _maxSuggestions = 5;

/// Clinic name with suggestions from the clinic list. [onSelected] gets the
/// picked clinic, or null once the text no longer names it.
class HealthClinicField extends ConsumerStatefulWidget {
  const HealthClinicField({
    super.key,
    required this.controller,
    required this.selected,
    required this.onSelected,
  });

  final TextEditingController controller;
  final VetSummary? selected;
  final ValueChanged<VetSummary?> onSelected;

  @override
  ConsumerState<HealthClinicField> createState() => _HealthClinicFieldState();
}

class _HealthClinicFieldState extends ConsumerState<HealthClinicField> {
  /// Keeps the focus and the keyboard when the box is rearranged.
  final _fieldKey = GlobalKey();
  final _focusNode = FocusNode();
  Timer? _searchTimer;
  List<VetSummary> _suggestions = const [];
  bool _notInList = false;

  @override
  void dispose() {
    _searchTimer?.cancel();
    _focusNode.dispose();
    super.dispose();
  }

  void _handleChanged(String text) {
    if (widget.selected != null) widget.onSelected(null);
    _searchTimer?.cancel();
    final keyword = text.trim();
    if (keyword.isEmpty) {
      setState(() {
        _suggestions = const [];
        _notInList = false;
      });
      return;
    }
    _searchTimer = Timer(_searchDelay, () => _search(keyword));
  }

  Future<void> _search(String keyword) async {
    List<VetSummary> found;
    try {
      final result = await ref
          .read(vetApiProvider)
          .search(VetSearchRequest(keyword: keyword, limit: _maxSuggestions));
      found = result.items;
    } on VetApiException {
      // The event can be saved without the list; the name goes to the note.
      found = const [];
    }
    final isCurrent =
        mounted &&
        widget.selected == null &&
        widget.controller.text.trim() == keyword;
    if (!isCurrent) return;
    setState(() {
      _suggestions = found;
      _notInList = found.isEmpty;
    });
  }

  void _select(VetSummary clinic) {
    _searchTimer?.cancel();
    widget.controller.text = clinic.name;
    widget.onSelected(clinic);
    setState(() {
      _suggestions = const [];
      _notInList = false;
    });
  }

  /// Whether every word of the name can stay whole beside the search icon.
  bool _wordsFitBesideIcon(BuildContext context, double boxWidth) {
    // The box padding, the icon and its gap, the space the theme keeps on both
    // sides of the text, and the cursor.
    const taken = 14 * 2 + (18 + 16) + (AppSpacing.s16 + 4) * 2 + 3;
    final style = Theme.of(context).textTheme.bodyLarge!;
    return widget.controller.text
        .split(RegExp(r'\s+'))
        .every(
          (word) => singleLineWidth(context, word, style) <= boxWidth - taken,
        );
  }

  /// Whether every word of the suggestions can stay whole beside the row icon.
  bool _wordsFitBesideRowIcon(BuildContext context, double listWidth) {
    // The row padding, the icon and its gap, as ListTile lays them out.
    const taken = 16 + 24 + 16 + 24;
    final theme = Theme.of(context).textTheme;
    final name = theme.bodyLarge!.merge(AppTextStyles.bodyStrong());
    final address = theme.bodyMedium!.merge(AppTextStyles.caption());
    return _suggestions.every(
      (clinic) =>
          longestWordWidth(context, clinic.name, name) <= listWidth - taken &&
          longestWordWidth(context, clinic.address, address) <=
              listWidth - taken,
    );
  }

  Widget _suggestionRow(VetSummary clinic, {required bool iconAbove}) {
    const icon = Icon(Icons.local_hospital_outlined);
    return ListTile(
      key: Key('add-health-clinic-option-${clinic.id}'),
      leading: iconAbove ? null : icon,
      contentPadding: iconAbove
          ? const EdgeInsets.symmetric(horizontal: AppSpacing.s8)
          : null,
      title: iconAbove
          ? Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                icon,
                const SizedBox(height: AppSpacing.s4),
                // A web address too long even for this line wraps at its dot.
                LayoutBuilder(
                  builder: (context, constraints) => Text(
                    breakBeforeDots(
                      context,
                      clinic.name,
                      AppTextStyles.bodyStrong(),
                      maxWidth: constraints.maxWidth,
                    ),
                    semanticsLabel: clinic.name,
                    style: AppTextStyles.bodyStrong(),
                  ),
                ),
              ],
            )
          : Text(clinic.name, style: AppTextStyles.bodyStrong()),
      subtitle: Text(clinic.address, style: AppTextStyles.caption()),
      onTap: () => _select(clinic),
    );
  }

  Widget _searchBox(
    BuildContext context, {
    required bool roomy,
    required bool iconAbove,
  }) {
    final field = KeyedSubtree(
      key: _fieldKey,
      child: Semantics(
        label: 'Phòng khám, tùy chọn',
        child: TextField(
          key: const Key('add-health-clinic-input'),
          controller: widget.controller,
          focusNode: _focusNode,
          onChanged: _handleChanged,
          textInputAction: TextInputAction.next,
          // A picked clinic name can be longer than the line. It wraps there,
          // but the value stays a single line.
          maxLines: roomy ? null : 1,
          keyboardType: TextInputType.text,
          inputFormatters: [FilteringTextInputFormatter.singleLineFormatter],
          decoration: InputDecoration(
            icon: iconAbove ? null : const Icon(Icons.search_rounded),
            contentPadding: iconAbove
                ? const EdgeInsets.symmetric(vertical: AppSpacing.s12)
                : null,
            hintText: 'Tìm kiếm phòng khám...',
            maintainHintSize: !roomy,
            isDense: true,
            border: InputBorder.none,
          ),
        ),
      ),
    );
    final box = Container(
      constraints: const BoxConstraints(minHeight: 48),
      padding: EdgeInsets.symmetric(horizontal: iconAbove ? AppSpacing.s8 : 14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(18),
      ),
      // A long word, such as a web address, gets the whole box: the icon
      // moves to a row of its own.
      child: iconAbove
          ? Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.only(left: 4, top: AppSpacing.s12),
                  child: Icon(
                    Icons.search_rounded,
                    size: 18,
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ),
                field,
              ],
            )
          : field,
    );
    // A tap anywhere in the box, on the icon too, goes to the input. A screen
    // reader still finds the input alone.
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      excludeFromSemantics: true,
      onTap: () => _focusNode.context
          ?.findAncestorStateOfType<EditableTextState>()
          ?.requestKeyboard(),
      child: box,
    );
  }

  @override
  Widget build(BuildContext context) {
    final roomy = needsRoomyText(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ListenableBuilder(
          listenable: widget.controller,
          builder: (context, _) => LayoutBuilder(
            builder: (context, constraints) => _searchBox(
              context,
              roomy: roomy,
              iconAbove:
                  roomy && !_wordsFitBesideIcon(context, constraints.maxWidth),
            ),
          ),
        ),
        if (_suggestions.isNotEmpty) ...[
          const SizedBox(height: AppSpacing.s8),
          Material(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(18),
            clipBehavior: Clip.antiAlias,
            child: LayoutBuilder(
              builder: (context, constraints) {
                // The icons of all rows move together, so the texts stay in
                // line.
                final iconAbove =
                    roomy &&
                    !_wordsFitBesideRowIcon(context, constraints.maxWidth);
                return Column(
                  children: [
                    for (final clinic in _suggestions)
                      _suggestionRow(clinic, iconAbove: iconAbove),
                  ],
                );
              },
            ),
          ),
        ],
        if (_notInList) ...[
          const SizedBox(height: AppSpacing.s8),
          Text(
            'Chưa tìm thấy trong danh sách. Tên này sẽ được ghi vào ghi chú.',
            style: AppTextStyles.caption(color: AppColors.textSecondary),
          ),
        ],
      ],
    );
  }
}
