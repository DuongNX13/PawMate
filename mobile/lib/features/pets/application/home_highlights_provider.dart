import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../app/router/app_feature_availability.dart';
import '../../rescue/data/rescue_api.dart';
import '../../rescue/domain/rescue_case_models.dart';
import '../../vets/data/vet_api.dart';
import '../../vets/domain/vet_models.dart';

// The home cards are optional extras: a failed load hides or downgrades the
// card instead of retrying in the background, so no retry timers are left.
Duration? _noRetry(int retryCount, Object error) => null;

/// Newest open "missing" rescue case, or null when Rescue is off or empty.
final homeRescueAlertProvider = FutureProvider.autoDispose<RescueCaseSummary?>((
  ref,
) async {
  final availability = ref.watch(appFeatureAvailabilityProvider);
  if (!availability.rescueBrowse) return null;

  final page = await ref
      .watch(rescueApiProvider)
      .listCases(
        const RescueCaseQuery(
          status: RescueCaseStatus.missing,
          sort: RescueCaseSort.recent,
          limit: 1,
        ),
      );
  return page.items.isEmpty ? null : page.items.first;
}, retry: _noRetry);

/// First clinic in the curated vet list, or null when none is available.
final homeFeaturedVetProvider = FutureProvider.autoDispose<VetSummary?>((
  ref,
) async {
  final result = await ref
      .watch(vetApiProvider)
      .search(const VetSearchRequest(limit: 1));
  return result.items.isEmpty ? null : result.items.first;
}, retry: _noRetry);
