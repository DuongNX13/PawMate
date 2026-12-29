import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../app/router/app_navigation.dart';
import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/storage/form_draft_store.dart';
import '../../../core/widgets/pawmate_adaptive.dart';
import '../../../core/widgets/pawmate_button.dart';
import '../../../core/widgets/pawmate_roomy_text.dart';
import '../../pets/application/pet_list_provider.dart';
import '../../pets/domain/pet_profile.dart';
import '../../reminders/application/reminder_providers.dart';
import '../../vets/domain/vet_models.dart';
import '../application/health_record_providers.dart';
import '../data/health_record_api.dart';
import '../domain/health_record.dart';
import 'health_clinic_field.dart';

/// Same limit as the server (SRS: health notes up to 500 characters).
const _maxNoteLength = 500;

class AddHealthEventScreen extends ConsumerStatefulWidget {
  const AddHealthEventScreen({super.key, this.initialPetId, this.initialDate});

  final String? initialPetId;
  final DateTime? initialDate;

  @override
  ConsumerState<AddHealthEventScreen> createState() =>
      _AddHealthEventScreenState();
}

class _AddHealthEventScreenState extends ConsumerState<AddHealthEventScreen> {
  static const _draftForm = 'health-event';

  final _clinicController = TextEditingController();
  final _noteController = TextEditingController();

  late final FormDraftStore _drafts;
  VetSummary? _selectedClinic;
  String? _selectedPetId;
  HealthRecordType _selectedType = HealthRecordType.vaccination;
  late DateTime _selectedDate;
  TimeOfDay _selectedTime = const TimeOfDay(hour: 9, minute: 30);
  bool _isSaving = false;
  String? _saveError;

  @override
  void initState() {
    super.initState();
    _selectedPetId = widget.initialPetId;
    _selectedDate = widget.initialDate ?? DateTime.now();
    _drafts = ref.read(formDraftStoreProvider);
    _restoreDraft();
  }

  Future<void> _restoreDraft() async {
    final draft = await _drafts.read(_draftForm);
    if (!mounted) return;
    final requestedPetId = widget.initialPetId;
    final isForThisPet =
        requestedPetId == null || requestedPetId == draft?['petId'];
    final untouched =
        _clinicController.text.isEmpty && _noteController.text.isEmpty;
    if (draft != null && isForThisPet && untouched) {
      setState(() => _applyDraft(draft));
    }
    _clinicController.addListener(_storeDraft);
    _noteController.addListener(_storeDraft);
  }

  void _applyDraft(Map<String, Object?> draft) {
    final date = DateTime.tryParse(draft['date'] as String? ?? '');
    _selectedPetId = draft['petId'] as String?;
    _selectedType = healthRecordTypeFromApi(draft['type'] as String? ?? '');
    if (date != null) {
      _selectedDate = date;
      _selectedTime = TimeOfDay.fromDateTime(date);
    }
    _clinicController.text = draft['clinic'] as String? ?? '';
    _noteController.text = draft['note'] as String? ?? '';
  }

  void _storeDraft() {
    unawaited(
      _drafts.save(_draftForm, {
        'petId': _selectedPetId,
        'type': _selectedType.apiValue,
        'date': _eventDate.toIso8601String(),
        'clinic': _clinicController.text,
        'note': _noteController.text,
      }),
    );
  }

  void _change(VoidCallback change) {
    setState(change);
    _storeDraft();
  }

  DateTime get _eventDate => DateTime(
    _selectedDate.year,
    _selectedDate.month,
    _selectedDate.day,
    _selectedTime.hour,
    _selectedTime.minute,
  );

  @override
  void dispose() {
    // Leaving on purpose; Android stopping the app never gets here.
    unawaited(_drafts.save(_draftForm, null));
    _clinicController.dispose();
    _noteController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final cachedPets = ref.watch(petListProvider);
    final syncedPetsState = ref.watch(petBackendListProvider);
    final pets = syncedPetsState.maybeWhen(
      data: (items) => items,
      orElse: () => cachedPets,
    );
    final effectivePetId = _resolveSelectedPetId(pets);
    final keyboardOpen = MediaQuery.viewInsetsOf(context).bottom > 0;
    // A floating button would sit on the form of a small or enlarged screen,
    // so there it takes a row of its own below the list.
    final roomy = needsRoomyText(context);
    final saveButton = _SaveButton(
      key: const Key('add-health-save-button'),
      isSaving: _isSaving,
      enabled: !_isSaving && effectivePetId != null,
      onPressed: effectivePetId == null
          ? null
          : () => _saveEvent(effectivePetId),
    );

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: Stack(
                children: [
                  ListView(
                    padding: EdgeInsets.fromLTRB(
                      16,
                      12,
                      16,
                      keyboardOpen
                          ? 24
                          : roomy
                          ? 8
                          : 100,
                    ),
                    children: [
                      _KeptTogether(
                        children: [
                          _AddHealthHeader(
                            onBack: () =>
                                PawMateNavigation.backOrGo(context, '/health'),
                          ),
                          const SizedBox(height: 8),
                          _SectionHeader(
                            title: 'Chọn thú cưng',
                            trailing: syncedPetsState.isLoading
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : null,
                          ),
                          const SizedBox(height: 16),
                          if (pets.isEmpty)
                            _EmptyPetNotice(
                              onCreatePet: () => context.push(
                                '/pets/create?returnTo=%2Fhealth%2Fevents%2Fnew',
                              ),
                            )
                          else
                            _PetSelector(
                              pets: pets,
                              selectedPetId: effectivePetId,
                              onSelect: (petId) =>
                                  _change(() => _selectedPetId = petId),
                              onCreatePet: () => context.push(
                                '/pets/create?returnTo=%2Fhealth%2Fevents%2Fnew',
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 32),
                      _SectionHeader(
                        title: 'Loại sự kiện',
                        trailing: Text(
                          '* Bắt buộc',
                          style: AppTextStyles.captionStrong(
                            color: AppColors.error,
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      _EventTypeGrid(
                        selectedType: _selectedType,
                        onSelected: (type) =>
                            _change(() => _selectedType = type),
                      ),
                      const SizedBox(height: 28),
                      LayoutBuilder(
                        builder: (context, constraints) {
                          // Beside the value: 28 of padding and the 24 dp icon.
                          final isNarrow =
                              constraints.maxWidth < 340 ||
                              (roomy &&
                                  (constraints.maxWidth - 16) / 2 - 52 <
                                      singleLineWidth(
                                        context,
                                        _formatDisplayDate(_selectedDate),
                                        AppTextStyles.bodyStrong(),
                                      ));

                          if (isNarrow) {
                            return Column(
                              children: [
                                _PickerField(
                                  key: const Key('add-health-date-field'),
                                  label: 'Ngày thực hiện',
                                  value: _formatDisplayDate(_selectedDate),
                                  icon: Icons.calendar_month_outlined,
                                  onTap: _pickDate,
                                ),
                                const SizedBox(height: 14),
                                _PickerField(
                                  key: const Key('add-health-time-field'),
                                  label: 'Giờ',
                                  value: _formatTime(_selectedTime),
                                  icon: Icons.schedule_rounded,
                                  onTap: _pickTime,
                                ),
                              ],
                            );
                          }

                          return Row(
                            children: [
                              Expanded(
                                child: _PickerField(
                                  key: const Key('add-health-date-field'),
                                  label: 'Ngày thực hiện',
                                  value: _formatDisplayDate(_selectedDate),
                                  icon: Icons.calendar_month_outlined,
                                  onTap: _pickDate,
                                ),
                              ),
                              const SizedBox(width: 16),
                              Expanded(
                                child: _PickerField(
                                  key: const Key('add-health-time-field'),
                                  label: 'Giờ',
                                  value: _formatTime(_selectedTime),
                                  icon: Icons.schedule_rounded,
                                  onTap: _pickTime,
                                ),
                              ),
                            ],
                          );
                        },
                      ),
                      const SizedBox(height: 28),
                      _KeptTogether(
                        children: [
                          ExcludeSemantics(
                            child: _FieldLabel('Phòng khám (Tùy chọn)'),
                          ),
                          const SizedBox(height: 8),
                          HealthClinicField(
                            controller: _clinicController,
                            selected: _selectedClinic,
                            onSelected: (clinic) =>
                                setState(() => _selectedClinic = clinic),
                          ),
                          const SizedBox(height: 28),
                          ExcludeSemantics(
                            child: _FieldLabel('Ghi chú sức khỏe'),
                          ),
                          const SizedBox(height: 8),
                          _TextInputShell(
                            minHeight: 128,
                            padding: const EdgeInsets.fromLTRB(0, 4, 0, 4),
                            child: Semantics(
                              label: 'Ghi chú sức khỏe',
                              child: TextField(
                                key: const Key('add-health-note-input'),
                                controller: _noteController,
                                maxLines: 7,
                                minLines: 5,
                                style: AppTextStyles.body(),
                                textInputAction: TextInputAction.newline,
                                decoration: InputDecoration(
                                  hintText:
                                      'Bé Mochi vừa tiêm nhắc lại mũi 5 bệnh. Cần theo dõi phản ứng trong 24h tới.',
                                  hintStyle: AppTextStyles.body(
                                    color: AppColors.textSecondary,
                                  ),
                                  border: InputBorder.none,
                                  contentPadding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                  ),
                                ),
                              ),
                            ),
                          ),
                          if (_saveError != null) ...[
                            const SizedBox(height: 16),
                            _SaveError(message: _saveError!),
                          ],
                        ],
                      ),
                      if (keyboardOpen) ...[
                        const SizedBox(height: 16),
                        saveButton,
                      ],
                    ],
                  ),
                  if (!keyboardOpen && !roomy)
                    Positioned(
                      left: 16,
                      right: 16,
                      bottom: 8,
                      child: saveButton,
                    ),
                ],
              ),
            ),
            if (!keyboardOpen && roomy)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                child: saveButton,
              ),
          ],
        ),
      ),
    );
  }

  String? _resolveSelectedPetId(List<PetProfile> pets) {
    if (pets.isEmpty) {
      return null;
    }
    final selected = _selectedPetId;
    if (selected != null && pets.any((pet) => pet.id == selected)) {
      return selected;
    }
    return pets.first.id;
  }

  Future<void> _pickDate() async {
    final picked = await showPawMateAdaptiveDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: DateTime(2000),
      lastDate: DateTime.now().add(const Duration(days: 3650)),
      currentDate: DateTime.now(),
      title: 'Chọn ngày sự kiện',
    );
    if (picked != null) {
      _change(() => _selectedDate = picked);
    }
  }

  Future<void> _pickTime() async {
    final picked = await showPawMateAdaptiveTimePicker(
      context: context,
      initialTime: _selectedTime,
      title: 'Chọn giờ sự kiện',
    );
    if (picked != null) {
      _change(() => _selectedTime = picked);
    }
  }

  /// A clinic outside the list has no id, so its name is kept in the note.
  String _noteToSave() {
    final note = _noteController.text.trim();
    final clinicName = _clinicController.text.trim();
    if (clinicName.isEmpty || _selectedClinic != null) return note;
    return ['Phòng khám: $clinicName', if (note.isNotEmpty) note].join('\n');
  }

  Future<void> _saveEvent(String petId) async {
    final noteLength = _noteToSave().length;
    if (noteLength > _maxNoteLength) {
      setState(
        () => _saveError =
            'Ghi chú tối đa $_maxNoteLength ký tự, tính cả tên phòng khám. '
            'Bạn đang có $noteLength.',
      );
      return;
    }

    setState(() {
      _isSaving = true;
      _saveError = null;
    });

    try {
      final accessToken = await ref.read(
        healthRecordAccessTokenProvider.future,
      );
      if (accessToken == null) {
        throw const HealthRecordApiException(
          'Bạn cần đăng nhập để lưu hồ sơ sức khỏe.',
          code: 'AUTH_REQUIRED',
          statusCode: 401,
        );
      }

      await ref
          .read(healthRecordApiProvider)
          .createRecord(
            petId,
            CreateHealthRecordInput(
              type: _selectedType,
              date: _eventDate,
              time: _formatTime(_selectedTime),
              title: _eventTitle(_selectedType),
              note: _noteToSave(),
              vetId: _selectedClinic?.id,
            ),
            accessToken: accessToken,
          );

      ref.invalidate(
        healthRecordListProvider(HealthRecordListQuery(petId: petId)),
      );
      for (final type in HealthRecordType.values) {
        ref.invalidate(
          healthRecordListProvider(
            HealthRecordListQuery(petId: petId, type: type),
          ),
        );
      }
      ref.invalidate(upcomingRemindersProvider);

      if (!mounted) {
        return;
      }

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          behavior: SnackBarBehavior.fixed,
          content: Text('Đã lưu sự kiện sức khỏe.'),
        ),
      );
      PawMateNavigation.backOrGo(context, '/health');
    } catch (error) {
      if (!mounted) {
        return;
      }
      setState(() {
        _isSaving = false;
        _saveError = _errorMessage(error);
      });
    }
  }
}

class _AddHealthHeader extends StatelessWidget {
  const _AddHealthHeader({required this.onBack});

  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final usesExpandedTextLayout =
        MediaQuery.textScalerOf(context).scale(1) >
        AppControlSize.compactButtonMaxTextScale;
    return Row(
      children: [
        PawMateAdaptiveBackButton(
          key: const Key('add-health-back-button'),
          onPressed: onBack,
        ),
        Expanded(
          child: usesExpandedTextLayout
              ? Semantics(
                  header: true,
                  label: 'Thêm sự kiện sức khỏe',
                  child: ExcludeSemantics(
                    child: Text(
                      'Thêm sự kiện',
                      maxLines: null,
                      overflow: TextOverflow.visible,
                      style: AppTextStyles.appBarTitle(),
                    ),
                  ),
                )
              : Text(
                  'Thêm sự kiện sức khỏe',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: AppTextStyles.appBarTitle(),
                ),
        ),
      ],
    );
  }
}

/// Builds [children] as one item of the form. A lazy list drops an item that has
/// left the screen, together with the clinic suggestions it holds, and the
/// shorter list of a small screen gets there sooner. Each child is still a
/// separate step for a screen reader.
class _KeptTogether extends StatelessWidget {
  const _KeptTogether({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final child in children)
          child is SizedBox ? child : Semantics(container: true, child: child),
      ],
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title, this.trailing});

  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Expanded(child: _FieldLabel(title)),
        ?trailing,
      ],
    );
  }
}

class _FieldLabel extends StatelessWidget {
  const _FieldLabel(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: AppTextStyles.label(color: AppColors.textSecondary),
    );
  }
}

class _PetSelector extends StatelessWidget {
  const _PetSelector({
    required this.pets,
    required this.selectedPetId,
    required this.onSelect,
    required this.onCreatePet,
  });

  final List<PetProfile> pets;
  final String? selectedPetId;
  final ValueChanged<String> onSelect;
  final VoidCallback onCreatePet;

  @override
  Widget build(BuildContext context) {
    final visiblePets = pets.take(2).toList();

    return LayoutBuilder(
      builder: (context, constraints) {
        var addWidth = _avatarSize;
        var petWidths = List.filled(visiblePets.length, _avatarSize);
        if (needsRoomyText(context)) {
          addWidth = math.max(addWidth, _labelWidth(context, 'Thêm'));
          petWidths = _petWidths(
            context,
            visiblePets,
            free:
                constraints.maxWidth - addWidth - _petGap * visiblePets.length,
            most: constraints.maxWidth,
          );
        }
        return SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (final (index, pet) in visiblePets.indexed) ...[
                _PetOption(
                  pet: pet,
                  width: petWidths[index],
                  selected: pet.id == selectedPetId,
                  onTap: () => onSelect(pet.id),
                ),
                const SizedBox(width: _petGap),
              ],
              _AddPetOption(width: addWidth, onTap: onCreatePet),
            ],
          ),
        );
      },
    );
  }
}

const _avatarSize = 64.0;
const _petGap = 16.0;

double _labelWidth(BuildContext context, String text) =>
    singleLineWidth(context, text, AppTextStyles.label()).ceilToDouble();

/// Long names take the width that short ones leave in [free], then wrap. A
/// column holds the longest word of its name, up to [most], the width of the
/// row, which then scrolls.
List<double> _petWidths(
  BuildContext context,
  List<PetProfile> pets, {
  required double free,
  required double most,
}) {
  final natural = [
    for (final pet in pets)
      math.max(_avatarSize, _labelWidth(context, pet.name)),
  ];
  // Very large text still needs room for whole words; the row then scrolls.
  final floor =
      MediaQuery.textScalerOf(context).scale(1) >
          AppControlSize.compactButtonMaxTextScale
      ? 120.0
      : _avatarSize;
  final least = [
    for (final pet in pets)
      math.max(
        floor,
        math.min(
          most,
          longestWordWidth(
            context,
            pet.name,
            AppTextStyles.label(),
          ).ceilToDouble(),
        ),
      ),
  ];
  final widths = List.filled(pets.length, _avatarSize);
  final shortestFirst = List.generate(pets.length, (index) => index)
    ..sort((a, b) => natural[a].compareTo(natural[b]));
  var left = free;
  for (final (done, index) in shortestFirst.indexed) {
    final share = math.max(
      least[index],
      (left / (pets.length - done)).floorToDouble(),
    );
    widths[index] = math.min(natural[index], share);
    left -= widths[index];
  }
  return widths;
}

class _PetOption extends StatelessWidget {
  const _PetOption({
    required this.pet,
    required this.width,
    required this.selected,
    required this.onTap,
  });

  final PetProfile pet;
  final double width;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final wraps = needsRoomyText(context);
    return Semantics(
      button: true,
      selected: selected,
      child: InkWell(
        key: Key('add-health-pet-${pet.id}'),
        borderRadius: BorderRadius.circular(56),
        onTap: onTap,
        child: SizedBox(
          width: width,
          child: Column(
            children: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  Container(
                    width: 64,
                    height: 64,
                    padding: const EdgeInsets.all(2),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: selected
                            ? AppColors.primary500
                            : AppColors.border,
                        width: selected ? 2 : 1,
                      ),
                    ),
                    child: CircleAvatar(
                      backgroundColor: AppColors.surfaceContainer,
                      backgroundImage: _petAvatar(pet),
                      child: pet.avatarPath == null
                          ? Text(
                              _petInitial(pet.name),
                              style: Theme.of(context).textTheme.headlineMedium
                                  ?.copyWith(fontWeight: FontWeight.w700),
                            )
                          : null,
                    ),
                  ),
                  if (selected)
                    Positioned(
                      right: 1,
                      bottom: 1,
                      child: Container(
                        width: 24,
                        height: 24,
                        decoration: BoxDecoration(
                          color: AppColors.deepGreen,
                          shape: BoxShape.circle,
                          border: Border.all(color: AppColors.white, width: 2),
                        ),
                        child: const Icon(
                          Icons.check_rounded,
                          color: AppColors.white,
                          size: 15,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 6),
              Text(
                pet.name,
                maxLines: wraps ? null : 1,
                overflow: wraps ? TextOverflow.visible : TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: AppTextStyles.label(
                  color: selected
                      ? AppColors.primary500
                      : AppColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _AddPetOption extends StatelessWidget {
  const _AddPetOption({required this.width, required this.onTap});

  final double width;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      child: InkWell(
        key: const Key('add-health-add-pet-option'),
        borderRadius: BorderRadius.circular(56),
        onTap: onTap,
        child: SizedBox(
          width: width,
          child: Column(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: AppColors.border, width: 1.5),
                ),
                child: const Icon(
                  Icons.add_rounded,
                  color: AppColors.textMuted,
                  size: 28,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Thêm',
                style: AppTextStyles.label(color: AppColors.textSecondary),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _EmptyPetNotice extends StatelessWidget {
  const _EmptyPetNotice({required this.onCreatePet});

  final VoidCallback onCreatePet;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.xl),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Chưa có thú cưng',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Tạo hồ sơ thú cưng trước khi lưu sự kiện sức khỏe.',
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 14),
          OutlinedButton.icon(
            onPressed: onCreatePet,
            icon: const Icon(Icons.add_rounded),
            label: const Text('Thêm thú cưng'),
          ),
        ],
      ),
    );
  }
}

const _visibleTypes = 3;
const _typeGap = 14.0;

/// The cut-off fourth card shows that the row scrolls.
const _nextTypePeek = 0.3;

class _EventTypeGrid extends StatelessWidget {
  const _EventTypeGrid({required this.selectedType, required this.onSelected});

  final HealthRecordType selectedType;
  final ValueChanged<HealthRecordType> onSelected;

  @override
  Widget build(BuildContext context) {
    final options = const [
      HealthRecordType.vaccination,
      HealthRecordType.checkup,
      HealthRecordType.deworming,
      HealthRecordType.medication,
      HealthRecordType.allergy,
      HealthRecordType.note,
    ];

    final usesExpandedTextLayout =
        MediaQuery.textScalerOf(context).scale(1) >
        AppControlSize.compactButtonMaxTextScale;

    if (usesExpandedTextLayout) {
      return Column(
        children: [
          for (var i = 0; i < options.length; i++) ...[
            _EventTypeCard(
              type: options[i],
              selected: selectedType == options[i],
              onTap: () => onSelected(options[i]),
              expandedTextLayout: true,
            ),
            if (i != options.length - 1) const SizedBox(height: 12),
          ],
        ],
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final cardWidth =
            (constraints.maxWidth - _visibleTypes * _typeGap) /
            (_visibleTypes + _nextTypePeek);
        return SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          clipBehavior: Clip.none,
          child: Row(
            children: [
              for (final type in options) ...[
                if (type != options.first) const SizedBox(width: _typeGap),
                SizedBox(
                  width: cardWidth,
                  child: _EventTypeCard(
                    type: type,
                    selected: selectedType == type,
                    onTap: () => onSelected(type),
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}

class _EventTypeCard extends StatelessWidget {
  const _EventTypeCard({
    required this.type,
    required this.selected,
    required this.onTap,
    this.expandedTextLayout = false,
  });

  final HealthRecordType type;
  final bool selected;
  final VoidCallback onTap;
  final bool expandedTextLayout;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      child: InkWell(
        key: Key('add-health-event-type-${type.apiValue}'),
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          constraints: BoxConstraints(minHeight: expandedTextLayout ? 64 : 78),
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
          decoration: BoxDecoration(
            color: selected ? AppColors.primarySoft : AppColors.surface,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: selected ? AppColors.deepGreen : Colors.transparent,
              width: selected ? 1.5 : 1,
            ),
            boxShadow: selected
                ? const []
                : [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.04),
                      blurRadius: 18,
                      offset: const Offset(0, 10),
                    ),
                  ],
          ),
          child: expandedTextLayout
              ? Row(
                  children: [
                    Icon(_eventIcon(type), color: AppColors.brown, size: 24),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        _eventLabel(type),
                        maxLines: null,
                        overflow: TextOverflow.visible,
                        style: AppTextStyles.captionStrong(
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ),
                  ],
                )
              : Column(
                  mainAxisSize: MainAxisSize.min,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(_eventIcon(type), color: AppColors.brown, size: 24),
                    const SizedBox(height: 6),
                    Text(
                      _eventLabel(type),
                      maxLines: 2,
                      textAlign: TextAlign.center,
                      overflow: TextOverflow.ellipsis,
                      style: AppTextStyles.captionStrong(
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
        ),
      ),
    );
  }
}

class _PickerField extends StatelessWidget {
  const _PickerField({
    super.key,
    required this.label,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final String value;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        ExcludeSemantics(child: _FieldLabel(label)),
        const SizedBox(height: 8),
        Material(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(18),
          child: Semantics(
            button: true,
            label: label,
            child: InkWell(
              borderRadius: BorderRadius.circular(18),
              onTap: onTap,
              child: Container(
                constraints: const BoxConstraints(minHeight: 48),
                padding: const EdgeInsets.symmetric(horizontal: 14),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        value,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppTextStyles.bodyStrong(),
                      ),
                    ),
                    Icon(icon, color: AppColors.textMuted, size: 24),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _TextInputShell extends StatelessWidget {
  const _TextInputShell({
    required this.child,
    this.minHeight = 48,
    this.padding = const EdgeInsets.symmetric(horizontal: 14),
  });

  final Widget child;
  final double minHeight;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(minHeight: minHeight),
      padding: padding,
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(18),
      ),
      child: child,
    );
  }
}

class _SaveError extends StatelessWidget {
  const _SaveError({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.errorSoft,
        borderRadius: BorderRadius.circular(AppRadius.md),
        border: Border.all(color: AppColors.error),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.error_outline_rounded, color: AppColors.error),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppColors.error,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _SaveButton extends StatelessWidget {
  const _SaveButton({
    super.key,
    required this.isSaving,
    required this.enabled,
    required this.onPressed,
  });

  final bool isSaving;
  final bool enabled;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return PawMateButton(
      label: isSaving ? 'Đang lưu...' : 'Lưu sự kiện',
      onPressed: enabled ? onPressed : null,
      isLoading: isSaving,
      leadingIcon: isSaving ? null : Icons.save_rounded,
      compact: true,
    );
  }
}

ImageProvider? _petAvatar(PetProfile pet) {
  final path = pet.avatarPath;
  if (path == null || path.trim().isEmpty) {
    return null;
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return NetworkImage(path);
  }
  return AssetImage(path);
}

String _petInitial(String name) {
  final cleanName = name.trim();
  if (cleanName.isEmpty) {
    return '?';
  }
  return cleanName.substring(0, 1).toUpperCase();
}

IconData _eventIcon(HealthRecordType type) {
  switch (type) {
    case HealthRecordType.vaccination:
      return Icons.vaccines_outlined;
    case HealthRecordType.checkup:
      return Icons.medical_services_outlined;
    case HealthRecordType.deworming:
      return Icons.bug_report_outlined;
    case HealthRecordType.grooming:
      return Icons.content_cut_rounded;
    case HealthRecordType.medication:
      return Icons.medication_liquid_outlined;
    case HealthRecordType.allergy:
      return Icons.health_and_safety_outlined;
    case HealthRecordType.note:
      return Icons.notes_rounded;
  }
}

String _eventLabel(HealthRecordType type) {
  switch (type) {
    case HealthRecordType.checkup:
      return 'Khám định kỳ';
    default:
      return type.label;
  }
}

String _eventTitle(HealthRecordType type) {
  switch (type) {
    case HealthRecordType.checkup:
      return 'Khám định kỳ';
    default:
      return type.defaultTitle;
  }
}

String _formatDisplayDate(DateTime value) {
  final day = value.day.toString().padLeft(2, '0');
  final month = value.month.toString().padLeft(2, '0');
  return '$day/$month/${value.year}';
}

String _formatTime(TimeOfDay value) {
  final hour = value.hour.toString().padLeft(2, '0');
  final minute = value.minute.toString().padLeft(2, '0');
  return '$hour:$minute';
}

String _errorMessage(Object error) {
  if (error is HealthRecordApiException) {
    return error.message;
  }
  return 'Không thể lưu sự kiện lúc này. Vui lòng thử lại.';
}
