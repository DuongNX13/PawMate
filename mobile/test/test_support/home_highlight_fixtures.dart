import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:pawmate_mobile/features/pets/application/home_highlights_provider.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_case_models.dart';
import 'package:pawmate_mobile/features/vets/domain/vet_models.dart';

/// Banner text the home screen shows for [homeRescueFixture].
const homeRescueFixtureText = 'Mất Bông (Mèo mướp xám) tại Phường 7, Quận 3';

/// Rating line the home screen shows for [homeVetFixture].
const homeVetFixtureRating = '★ 4,6 · 12 đánh giá';

const homeVetFixture = VetSummary(
  id: 'vet-saigon-pet',
  name: 'Thú Y Sài Gòn Pet',
  city: 'Hồ Chí Minh',
  district: 'Quận 3',
  address: '12 Võ Văn Tần',
  phone: '02838123456',
  services: ['Khám tổng quát'],
  seedRank: 1,
  averageRating: 4.6,
  reviewCount: 12,
  readyForMap: true,
);

final homeRescueFixture = RescueCaseSummary(
  caseId: 'case-home-fixture',
  petName: 'Bông',
  species: RescueSpecies.cat,
  status: RescueCaseStatus.missing,
  lostAt: DateTime.utc(2026, 12, 1, 10),
  publicLocation: const RescuePublicLocation(
    areaLabel: 'Phường 7, Quận 3',
    approximateLatitude: 10.78,
    approximateLongitude: 106.69,
    privacyRadiusMeters: 500,
  ),
  media: const [],
  commentCount: 0,
  createdAt: DateTime.utc(2026, 12, 1, 10),
  updatedAt: DateTime.utc(2026, 12, 1, 10),
  breedOrColor: 'Mèo mướp xám',
);

/// Keeps the home rescue banner and clinic card off the network in widget
/// tests. Pass `withData: false` to render the empty/fallback versions.
List<Override> homeHighlightOverrides({bool withData = true}) => [
  homeRescueAlertProvider.overrideWithValue(
    AsyncValue<RescueCaseSummary?>.data(withData ? homeRescueFixture : null),
  ),
  homeFeaturedVetProvider.overrideWithValue(
    AsyncValue<VetSummary?>.data(withData ? homeVetFixture : null),
  ),
];
