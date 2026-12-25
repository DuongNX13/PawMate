import 'dart:async';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/storage/form_draft_store.dart';
import '../../auth/application/auth_session_coordinator.dart';

final petFormDraftProvider =
    NotifierProvider<PetFormDraftNotifier, PetFormDraft>(
      PetFormDraftNotifier.new,
    );

class PetFormDraft {
  const PetFormDraft({
    this.petId,
    this.avatarPath,
    this.name = '',
    this.species = 'dog',
    this.breed = '',
    this.dateOfBirth,
    this.weightText = '',
    this.color = '',
    this.microchip = '',
  });

  final String? petId;
  final String? avatarPath;
  final String name;
  final String species;
  final String breed;
  final DateTime? dateOfBirth;
  final String weightText;
  final String color;
  final String microchip;

  factory PetFormDraft.fromJson(Map<String, Object?> json) {
    String text(String key) => json[key] as String? ?? '';
    return PetFormDraft(
      avatarPath: json['avatarPath'] as String?,
      name: text('name'),
      species: json['species'] as String? ?? 'dog',
      breed: text('breed'),
      dateOfBirth: DateTime.tryParse(text('dateOfBirth')),
      weightText: text('weightText'),
      color: text('color'),
      microchip: text('microchip'),
    );
  }

  Map<String, Object?> toJson() => {
    'avatarPath': avatarPath,
    'name': name,
    'species': species,
    'breed': breed,
    'dateOfBirth': dateOfBirth?.toIso8601String(),
    'weightText': weightText,
    'color': color,
    'microchip': microchip,
  };

  bool get isEmpty {
    return petId == null &&
        avatarPath == null &&
        name.isEmpty &&
        species == 'dog' &&
        breed.isEmpty &&
        dateOfBirth == null &&
        weightText.isEmpty &&
        color.isEmpty &&
        microchip.isEmpty;
  }

  PetFormDraft copyWith({
    String? petId,
    bool clearPetId = false,
    String? avatarPath,
    bool clearAvatar = false,
    String? name,
    String? species,
    String? breed,
    DateTime? dateOfBirth,
    bool clearDateOfBirth = false,
    String? weightText,
    String? color,
    String? microchip,
  }) {
    return PetFormDraft(
      petId: clearPetId ? null : petId ?? this.petId,
      avatarPath: clearAvatar ? null : avatarPath ?? this.avatarPath,
      name: name ?? this.name,
      species: species ?? this.species,
      breed: breed ?? this.breed,
      dateOfBirth: clearDateOfBirth ? null : dateOfBirth ?? this.dateOfBirth,
      weightText: weightText ?? this.weightText,
      color: color ?? this.color,
      microchip: microchip ?? this.microchip,
    );
  }
}

class PetFormDraftNotifier extends Notifier<PetFormDraft> {
  @override
  PetFormDraft build() {
    ref.watch(authSessionRevisionProvider);
    return const PetFormDraft();
  }

  static const _form = 'pet-create';

  void replace(PetFormDraft draft) {
    final nothingTyped = draft.isEmpty && state.isEmpty;
    state = draft;
    if (!nothingTyped) _store();
  }

  /// The unfinished new pet from before Android stopped the app, if any.
  Future<PetFormDraft?> restore() async {
    final json = await ref.read(formDraftStoreProvider).read(_form);
    if (json == null) return null;
    final draft = PetFormDraft.fromJson(json);
    final photo = draft.avatarPath;
    final photoIsGone = photo != null && !File(photo).existsSync();
    return draft.copyWith(clearAvatar: photoIsGone);
  }

  // An existing pet is reloaded from the server, so only a new one is kept.
  void _store() {
    final isUnfinishedNewPet = state.petId == null && !state.isEmpty;
    unawaited(
      ref
          .read(formDraftStoreProvider)
          .save(_form, isUnfinishedNewPet ? state.toJson() : null),
    );
  }

  void update(PetFormDraft Function(PetFormDraft current) update) {
    replace(update(state));
  }

  void clear() {
    state = const PetFormDraft();
    _store();
  }
}
