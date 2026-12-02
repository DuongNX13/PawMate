import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../pets/application/pet_form_draft_provider.dart';

/// Pet details typed during onboarding, before the owner has an account.
@immutable
class OnboardingPetDraft {
  const OnboardingPetDraft({
    this.name = '',
    this.breed = '',
    this.ageYears,
    this.photoPath,
  });

  final String name;
  final String breed;
  final int? ageYears;
  final String? photoPath;

  bool get isEmpty =>
      name.isEmpty && breed.isEmpty && ageYears == null && photoPath == null;

  /// Seeds the first pet form. Onboarding only asks for whole years, so the
  /// birth date is an estimate the owner sees and can change before saving.
  PetFormDraft toPetFormDraft(DateTime today) {
    final years = ageYears;
    return PetFormDraft(
      name: name,
      breed: breed,
      avatarPath: photoPath,
      dateOfBirth: years == null
          ? null
          : DateTime(today.year - years, today.month, today.day),
    );
  }
}

abstract class OnboardingPetDraftStore {
  Future<OnboardingPetDraft?> load();
  Future<void> clear();
}

class SharedPreferencesOnboardingPetDraftStore
    implements OnboardingPetDraftStore {
  static const petNameKey = 'onboardingDraftPetName';
  static const breedKey = 'onboardingDraftBreed';
  static const ageKey = 'onboardingDraftAge';
  static const photoPathKey = 'onboardingDraftPhotoPath';

  @override
  Future<OnboardingPetDraft?> load() async {
    final prefs = await SharedPreferences.getInstance();
    final photoPath = prefs.getString(photoPathKey)?.trim();
    final draft = OnboardingPetDraft(
      name: prefs.getString(petNameKey)?.trim() ?? '',
      breed: prefs.getString(breedKey)?.trim() ?? '',
      ageYears: int.tryParse(prefs.getString(ageKey)?.trim() ?? ''),
      photoPath: _isReadableFile(photoPath) ? photoPath : null,
    );
    return draft.isEmpty ? null : draft;
  }

  @override
  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    for (final key in [petNameKey, breedKey, ageKey, photoPathKey]) {
      await prefs.remove(key);
    }
  }

  static bool _isReadableFile(String? path) {
    if (path == null || path.isEmpty) return false;
    try {
      return File(path).existsSync();
    } on FileSystemException {
      return false;
    }
  }
}

final onboardingPetDraftStoreProvider = Provider<OnboardingPetDraftStore>(
  (ref) => SharedPreferencesOnboardingPetDraftStore(),
);
