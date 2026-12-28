import 'dart:async';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/app/theme/app_tokens.dart';
import 'package:pawmate_mobile/features/adoption/application/adoption_runtime_providers.dart';
import 'package:pawmate_mobile/features/adoption/data/adoption_api.dart';
import 'package:pawmate_mobile/features/adoption/data/adoption_saved_listing_store.dart';
import 'package:pawmate_mobile/features/adoption/data/adoption_share_service.dart';
import 'package:pawmate_mobile/features/adoption/domain/adoption_models.dart';
import 'package:pawmate_mobile/features/adoption/presentation/adoption_profile_screen.dart';
import 'package:pawmate_mobile/features/auth/data/auth_api.dart';
import 'package:pawmate_mobile/features/health/application/health_record_providers.dart';
import 'package:pawmate_mobile/features/health/data/health_record_api.dart';
import 'package:pawmate_mobile/features/health/domain/health_record.dart';
import 'package:pawmate_mobile/features/health/presentation/add_health_event_screen.dart';
import 'package:pawmate_mobile/features/notifications/application/notification_providers.dart';
import 'package:pawmate_mobile/features/pets/application/pet_list_provider.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_profile.dart';
import 'package:pawmate_mobile/features/preferences/application/preference_providers.dart';
import 'package:pawmate_mobile/features/profile/presentation/profile_screen.dart';
import 'package:pawmate_mobile/features/reminders/application/reminder_providers.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_map_provider.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_create_provider.dart';
import 'package:pawmate_mobile/features/rescue/application/rescue_home_provider.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_api.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_location_service.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_write_api.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_case_models.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_draft_models.dart';
import 'package:pawmate_mobile/features/rescue/domain/rescue_map_models.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_create_screen.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_map_canvas.dart';
import 'package:pawmate_mobile/features/rescue/presentation/rescue_map_screen.dart';
import 'package:pawmate_mobile/features/vets/data/vet_api.dart';
import 'package:pawmate_mobile/features/vets/domain/vet_models.dart';
import 'package:pawmate_mobile/features/vets/presentation/vet_list_screen.dart';

import '../features/adoption/adoption_ui_test_support.dart';
import '../features/rescue/rescue_test_fixtures.dart';
import 'day120_privacy_fixture.dart';
import 'home_highlight_fixtures.dart';
import 'small_screen_harness.dart';

// ---------------------------------------------------------------- vet list

enum VetListState { loaded, empty, error, longLabels }

/// The texts that make each state what it is. Every state of every screen has
/// such a list, read along with the rest of the screen, so a state that is gone
/// or has not arrived when the text is scanned cannot pass.
const vetListShows = {
  VetListState.loaded: [longClinicName, 'Phòng khám Bưởi'],
  VetListState.empty: ['Chưa có phòng khám phù hợp'],
  VetListState.error: ['Máy chủ đang bận, vui lòng thử lại sau.'],
  VetListState.longLabels: [
    'Phẫu thuật chỉnh hình và phục hồi chức năng',
    'Đang cập nhật',
  ],
};

Future<void> pumpVetList(
  WidgetTester tester,
  SmallScreen screen, {
  VetListState state = VetListState.loaded,
  String? clinicName,
}) => pumpSmallScreen(
  tester,
  screen,
  const VetListScreen(),
  overrides: [
    vetApiProvider.overrideWith((ref) => _VetApi(state, firstName: clinicName)),
  ],
);

VetSummary _clinic(
  String id, {
  String? name,
  String address = longAddress,
  bool is24h = false,
  bool? isOpen = true,
  List<String> services = const ['Khám tổng quát', 'Tiêm phòng', 'Phẫu thuật'],
}) => VetSummary(
  id: id,
  name: name ?? longClinicName,
  city: 'TP Hồ Chí Minh',
  district: 'Quận 1',
  address: address,
  phone: '02838123456',
  services: services,
  seedRank: 1,
  averageRating: 4.8,
  reviewCount: 128,
  is24h: is24h,
  isOpen: isOpen,
  readyForMap: true,
  latitude: 10.7769,
  longitude: 106.7009,
  distanceMeters: 1250,
);

class _VetApi extends VetApi {
  _VetApi(this.state, {this.firstName, this.only}) : super(Dio());

  final VetListState state;
  final String? firstName;

  /// When set, the list holds this clinic alone.
  final ({String name, String address})? only;

  @override
  Future<VetSearchResult> search(VetSearchRequest request) async {
    if (state == VetListState.error) {
      throw const VetApiException('Máy chủ đang bận, vui lòng thử lại sau.');
    }
    if (only case final clinic?) {
      return VetSearchResult(
        items: [_clinic('vet-1', name: clinic.name, address: clinic.address)],
        total: 1,
        limit: 20,
      );
    }
    final items = switch (state) {
      VetListState.empty => const <VetSummary>[],
      // Service names come from the server and can be long, and a clinic may
      // not have said yet whether it is open.
      VetListState.longLabels => [
        _clinic(
          'vet-1',
          isOpen: null,
          services: const [
            'Phẫu thuật chỉnh hình và phục hồi chức năng',
            'Cấp cứu ngoài giờ',
          ],
        ),
      ],
      _ => [
        _clinic('vet-1', name: firstName),
        _clinic('vet-2', is24h: true),
        _clinic('vet-3', name: 'Phòng khám Bưởi'),
      ],
    };
    return VetSearchResult(
      items: items,
      total: state == VetListState.empty ? 0 : clinicTotal,
      limit: 20,
    );
  }
}

// ----------------------------------------------------------- rescue create

enum RescueForm { blank, filled, filledDog, invalid }

/// See [vetListShows]. The two filled forms differ only in the chosen species,
/// which no text names; the tests check it apart.
const rescueFormShows = {
  RescueForm.blank: ['VD: Mochi', 'Chọn giờ và ngày'],
  RescueForm.filled: [longPetName, 'Poodle lai, trắng kem đốm nâu'],
  RescueForm.filledDog: [longPetName, 'Poodle lai, trắng kem đốm nâu'],
  RescueForm.invalid: ['Vui lòng nhập tên thú cưng (tối đa 50 ký tự).'],
};

Future<void> pumpRescueCreate(
  WidgetTester tester,
  SmallScreen screen, {
  RescueForm form = RescueForm.filled,
  String address = longAddress,
}) async {
  final container = ProviderContainer(
    overrides: [
      rescueWriteSourceProvider.overrideWithValue(_WriteSource()),
      privacyDefaultsProvider.overrideWith(Day120PrivacyFixture.new),
    ],
  );
  addTearDown(container.dispose);
  final subscription = container.listen(rescueCreateProvider, (_, _) {});
  addTearDown(subscription.close);
  if (form == RescueForm.filled || form == RescueForm.filledDog) {
    final notifier = container.read(rescueCreateProvider.notifier);
    notifier.setMedia(const [
      RescueDraftMedia(
        path: 'asset:assets/images/rescue/p2_02_pet.png',
        mimeType: 'image/png',
        sizeBytes: 29196,
      ),
    ]);
    notifier.setPetName(longPetName);
    notifier.setSpecies(
      form == RescueForm.filledDog
          ? RescueDraftSpecies.dog
          : RescueDraftSpecies.other,
    );
    notifier.setBreedOrColor('Poodle lai, trắng kem đốm nâu');
    notifier.setLocation(
      RescueDraftLocation(
        latitude: 10.7769,
        longitude: 106.7009,
        formattedAddress: address,
      ),
    );
    notifier.setLostAt(DateTime(2026, 12, 23, 9, 30));
  }
  await pumpSmallScreen(
    tester,
    screen,
    const RescueCreateScreen(),
    container: container,
  );
  if (form == RescueForm.invalid) {
    await tester.tap(find.text('Tiếp tục'));
    await settleSmallScreen(tester);
  }
}

class _WriteSource implements RescueWriteSource {
  @override
  Future<RescueDraft> createDraft({
    required String accessToken,
    String source = 'rescue_home',
  }) async => const RescueDraft(draftId: 'draft', version: 1);

  @override
  Future<RescueDraft> updateDraft({
    required String accessToken,
    required String draftId,
    required int expectedVersion,
    required Map<String, Object?> patch,
  }) async => const RescueDraft(draftId: 'draft', version: 2);

  @override
  Future<RescueCaseDetail> publishDraft({
    required String accessToken,
    required String draftId,
    required int expectedVersion,
  }) async => sampleCaseDetail();

  @override
  Future<RescueDraftMedia> uploadMedia({
    required String accessToken,
    required RescueDraftMedia media,
  }) async => media;
}

// ----------------------------------------------------------------- profile

enum ProfileState {
  loaded,
  unverified,
  noPets,
  petsError,
  petsLoading,
  shortNames,
  shortAccount,
}

/// See [vetListShows].
const profileShows = {
  ProfileState.loaded: ['Email đã xác minh', longPetName],
  ProfileState.unverified: ['Chờ xác minh'],
  ProfileState.noPets: ['Chưa có thú cưng'],
  ProfileState.petsError: ['Chưa tải được thú cưng'],
  ProfileState.petsLoading: ['Đang tải thú cưng'],
  ProfileState.shortNames: ['Mochi'],
  ProfileState.shortAccount: ['An'],
};

Future<void> pumpProfile(
  WidgetTester tester,
  SmallScreen screen, {
  ProfileState state = ProfileState.loaded,
  String email = longEmail,
  String? displayName,
  String petName = longPetName,
}) => pumpSmallScreen(
  tester,
  screen,
  const ProfileScreen(avatarAsset: 'assets/images/profile/p1_16_owner.png'),
  overrides: [
    ...homeHighlightOverrides(),
    notificationUnreadCountProvider.overrideWith((ref) => 1),
    profileSessionProvider.overrideWithValue(
      AsyncValue<AuthSession?>.data(
        AuthSession(
          user: AuthUser(
            id: 'user-long',
            email: email,
            authProvider: 'email',
            emailVerified: state != ProfileState.unverified,
            displayName:
                displayName ??
                (state == ProfileState.shortAccount ? 'An' : longOwnerName),
          ),
          accessToken: 'access',
          refreshToken: 'refresh',
          accessTokenExpiresAt: '2030-01-01T00:00:00Z',
          refreshTokenExpiresAt: '2030-01-01T00:00:00Z',
        ),
      ),
    ),
    petBackendListProvider.overrideWithValue(switch (state) {
      ProfileState.noPets => const AsyncValue<List<PetProfile>>.data([]),
      ProfileState.petsError => AsyncValue<List<PetProfile>>.error(
        'offline',
        StackTrace.empty,
      ),
      ProfileState.petsLoading => const AsyncValue<List<PetProfile>>.loading(),
      ProfileState.shortNames => AsyncValue<List<PetProfile>>.data(
        _pets('assets/images/profile/p1_16', firstName: 'Mochi'),
      ),
      _ => AsyncValue<List<PetProfile>>.data(
        _pets('assets/images/profile/p1_16', firstName: petName),
      ),
    }),
  ],
);

List<PetProfile> _pets(String avatarPrefix, {String firstName = longPetName}) =>
    [
      PetProfile(
        id: 'p-long',
        name: firstName,
        species: 'dog',
        breed: 'Poodle',
        gender: 'female',
        dateOfBirth: DateTime(2022, 4, 12),
        weightKg: 5.4,
        healthStatus: 'healthy',
        avatarPath: '${avatarPrefix}_mochi.png',
      ),
      PetProfile(
        id: 'p-short',
        name: shortPetName,
        species: 'cat',
        breed: 'Mèo mướp',
        gender: 'male',
        dateOfBirth: DateTime(2023, 2, 8),
        weightKg: 4.1,
        healthStatus: 'needs_vaccine',
        avatarPath: '${avatarPrefix}_kem.png',
      ),
    ];

// ------------------------------------------------------------ health event

enum HealthForm {
  initial,
  filled,

  /// The clinic list is open under the field.
  suggestions,

  /// The typed name matched no clinic, and a note under the field says so.
  notInList,
  clinicPicked,
  saving,
  saveError;

  /// The list and the note are kept only while their part of the form is built,
  /// so the form stays there and is read from there down.
  bool get staysAtClinic => this == suggestions || this == notInList;
}

const _healthNote = 'Đã tiêm nhắc lại mũi 5 bệnh, theo dõi trong 24 giờ.';

/// See [vetListShows].
const healthShows = {
  HealthForm.initial: ['Tìm kiếm phòng khám...'],
  HealthForm.filled: [_healthNote, 'Bệnh viện'],
  HealthForm.suggestions: [
    'Bệnh viện',
    longClinicName,
    'Phòng khám Bưởi',
    longAddress,
  ],
  HealthForm.notInList: [
    'Chưa tìm thấy trong danh sách. Tên này sẽ được ghi vào ghi chú.',
  ],
  HealthForm.clinicPicked: [longClinicName],
  HealthForm.saving: ['Đang lưu...'],
  HealthForm.saveError: ['Không lưu được, máy chủ đang bận. Vui lòng thử lại.'],
};

Future<void> pumpAddHealthEvent(
  WidgetTester tester,
  SmallScreen screen, {
  HealthForm form = HealthForm.filled,
  String petName = longPetName,
  ({String name, String address})? onlyClinic,
}) async {
  await pumpSmallScreen(
    tester,
    screen,
    AddHealthEventScreen(
      initialPetId: 'p-long',
      initialDate: DateTime(2026, 12, 23),
    ),
    overrides: [
      petBackendListProvider.overrideWith(
        (ref) async => _pets('assets/images/pets/p1_05', firstName: petName),
      ),
      healthRecordApiProvider.overrideWith((ref) => _HealthApi(form)),
      healthRecordAccessTokenProvider.overrideWith((ref) async => 'token'),
      upcomingRemindersProvider.overrideWith((ref) async => []),
      vetApiProvider.overrideWith(
        (ref) => _VetApi(
          form == HealthForm.notInList
              ? VetListState.empty
              : VetListState.loaded,
          only: onlyClinic,
        ),
      ),
    ],
  );
  if (form == HealthForm.initial) return;
  await _fill(tester, const Key('add-health-note-input'), _healthNote);
  await _fill(tester, const Key('add-health-clinic-input'), 'Bệnh viện');
  if (form.staysAtClinic) {
    await Scrollable.ensureVisible(
      tester.element(find.text('Phòng khám (Tùy chọn)')),
    );
    await settleSmallScreen(tester);
    return;
  }
  if (form == HealthForm.clinicPicked) {
    final option = find.byKey(const Key('add-health-clinic-option-vet-1'));
    await tester.ensureVisible(option);
    await settleSmallScreen(tester);
    await tester.tap(option);
    await settleSmallScreen(tester);
  }
  if (form == HealthForm.saving || form == HealthForm.saveError) {
    final save = find.byKey(const Key('add-health-save-button'));
    await tester.tap(save);
    await settleSmallScreen(tester);
  }
  FocusManager.instance.primaryFocus?.unfocus();
  await _toTop(tester);
}

/// Scrolls the lazy form until the field exists, then types into it.
Future<void> _fill(WidgetTester tester, Key key, String text) async {
  await tester.scrollUntilVisible(
    find.byKey(key),
    120,
    scrollable: find.byType(Scrollable).first,
  );
  await tester.pump();
  await tester.enterText(find.byKey(key), text);
  await settleSmallScreen(tester);
}

Future<void> _toTop(WidgetTester tester) async {
  tester
      .state<ScrollableState>(find.byType(Scrollable).first)
      .position
      .jumpTo(0);
  await settleSmallScreen(tester);
}

class _HealthApi extends HealthRecordApi {
  _HealthApi(this.form) : super(Dio());

  final HealthForm form;

  @override
  Future<HealthRecordListResult> listRecords(
    HealthRecordListQuery query, {
    required String accessToken,
  }) async =>
      HealthRecordListResult(items: const [], total: 0, limit: query.limit);

  @override
  Future<HealthRecord> createRecord(
    String petId,
    CreateHealthRecordInput input, {
    required String accessToken,
  }) {
    if (form == HealthForm.saving) return Completer<HealthRecord>().future;
    throw const HealthRecordApiException(
      'Không lưu được, máy chủ đang bận. Vui lòng thử lại.',
    );
  }
}

// -------------------------------------------------------------- rescue map

enum RescueMapView {
  loaded,
  selected,
  noLocation,
  locationDenied,
  locationTimeout,
  locationUnknown,
  empty,
  filteredEmpty,
  error,
  mapDown,
  stale,
}

/// See [vetListShows].
const rescueMapShows = {
  RescueMapView.loaded: ['Gần bạn nhất (2)', longPetName],
  RescueMapView.selected: ['Đang chọn $longPetName'],
  RescueMapView.noLocation: ['Thiết bị đang tắt định vị'],
  RescueMapView.locationDenied: ['Chưa có quyền vị trí'],
  RescueMapView.locationTimeout: ['Vị trí phản hồi chậm'],
  RescueMapView.locationUnknown: ['Không xác định được vị trí'],
  RescueMapView.empty: ['Chưa có ca phù hợp'],
  RescueMapView.filteredEmpty: ['Chưa có ca phù hợp', 'Xóa bộ lọc'],
  RescueMapView.error: ['Chưa tải được ca cứu hộ'],
  RescueMapView.mapDown: ['Bản đồ đang tạm gián đoạn'],
  RescueMapView.stale: [
    'Đang hiển thị bản cập nhật trước: Không tải được dữ liệu bản đồ cứu hộ. '
        'Vui lòng thử lại.',
  ],
};

const longAreaLabel = 'Phường Bến Nghé, Quận 1, TP Hồ Chí Minh';

Future<void> pumpRescueMap(
  WidgetTester tester,
  SmallScreen screen, {
  RescueMapView view = RescueMapView.loaded,
  String petName = longPetName,
}) async {
  final cases = [
    rescueCase(
      caseId: '11111111-1111-4111-8111-111111111111',
      petName: petName,
      species: RescueSpecies.dog,
      status: RescueCaseStatus.missing,
      areaLabel: longAreaLabel,
      breedOrColor: 'Poodle trắng kem',
      distanceMeters: 1250,
    ),
    rescueCase(
      caseId: '22222222-2222-4222-8222-222222222222',
      petName: shortPetName,
      species: RescueSpecies.cat,
      status: RescueCaseStatus.found,
      areaLabel: longAreaLabel,
      breedOrColor: 'Mèo mướp',
      distanceMeters: 2400,
    ),
  ];
  final withPhotos = [
    for (final (index, item) in cases.indexed)
      RescueCaseSummary(
        caseId: item.caseId,
        petName: item.petName,
        species: item.species,
        status: item.status,
        lostAt: item.lostAt,
        publicLocation: item.publicLocation,
        media: [
          RescuePublicMedia(
            mediaId: item.media.first.mediaId,
            mimeType: 'image/png',
            publicUrl: Uri.parse(
              'asset:assets/images/pets/'
              '${index == 0 ? 'p1_05_kem' : 'p1_05_mochi'}.png',
            ),
            createdAt: item.createdAt,
          ),
        ],
        commentCount: item.commentCount,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        breedOrColor: item.breedOrColor,
        ageLabel: item.ageLabel,
        distanceMeters: item.distanceMeters,
      ),
  ];
  await pumpSmallScreen(
    tester,
    screen,
    const RescueMapScreen(),
    overrides: [
      rescueApiProvider.overrideWithValue(switch (view) {
        RescueMapView.empty ||
        RescueMapView.filteredEmpty => FakeRescueSource(pages: [emptyPage()]),
        RescueMapView.error => _FailingRescueSource(),
        RescueMapView.stale => _StaleRescueSource(
          samplePage(items: withPhotos),
        ),
        _ => FakeRescueSource(pages: [samplePage(items: withPhotos)]),
      }),
      rescueClockProvider.overrideWithValue(fixedRescueClock()),
      rescueLocationServiceProvider.overrideWithValue(
        _LocationService(switch (view) {
          RescueMapView.noLocation => RescueLocationFailureType.serviceDisabled,
          RescueMapView.locationDenied =>
            RescueLocationFailureType.permissionDenied,
          RescueMapView.locationTimeout => RescueLocationFailureType.timeout,
          RescueMapView.locationUnknown => RescueLocationFailureType.unknown,
          _ => null,
        }),
      ),
      rescueMapCanvasBuilderProvider.overrideWithValue(_mapStandIn),
    ],
  );
  final notifier = ProviderScope.containerOf(
    tester.element(find.byType(RescueMapScreen)),
  ).read(rescueMapProvider.notifier);
  switch (view) {
    case RescueMapView.selected:
      // A pin tap selects a case. The pins are drawn by the real map, which a
      // test cannot show, so select through the same notifier call.
      notifier.selectCase('11111111-1111-4111-8111-111111111111');
    case RescueMapView.filteredEmpty:
      await notifier.selectSpecies(RescueSpecies.cat);
    case RescueMapView.mapDown:
      notifier.markMapUnavailable();
    case RescueMapView.stale:
      await notifier.refresh();
    default:
      return;
  }
  await settleSmallScreen(tester);
}

/// Answers once, then fails, so the screen keeps showing what it already had.
class _StaleRescueSource extends FakeRescueSource {
  _StaleRescueSource(RescueCasePage page) : super(pages: [page]);

  @override
  Future<RescueCasePage> listCases(RescueCaseQuery query) async {
    if (callCount > 0) throw StateError('offline');
    return super.listCases(query);
  }
}

class _FailingRescueSource extends FakeRescueSource {
  @override
  Future<RescueCasePage> listCases(RescueCaseQuery query) async =>
      throw StateError('offline');
}

class _LocationService implements RescueLocationService {
  const _LocationService(this.failure);

  final RescueLocationFailureType? failure;

  @override
  Future<RescueMapLocation> resolveCurrentLocation({
    RescueLocationRequest? request,
  }) async {
    if (failure case final type?) {
      throw RescueLocationException(
        type,
        'Thiết bị đang tắt định vị. Bạn vẫn có thể xem danh sách theo thời gian.',
      );
    }
    return const RescueMapLocation(latitude: 10.7769, longitude: 106.7009);
  }
}

/// A plain street grid: tiles come from the network, and labels drawn on the
/// map are outside this check anyway.
Widget _mapStandIn(
  RescueMapLocation center,
  List<RescueCaseSummary> items,
  ValueChanged<String> onMarkerTap,
  ValueChanged<Object> onMapUnavailable,
) => const ColoredBox(
  key: Key('rescue-map-stand-in'),
  color: AppColors.lightBeige,
  child: CustomPaint(painter: _StreetPainter(), size: Size.infinite),
);

class _StreetPainter extends CustomPainter {
  const _StreetPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final street = Paint()
      ..color = Colors.white
      ..strokeWidth = 6;
    for (var x = 24.0; x < size.width; x += 64) {
      canvas.drawLine(Offset(x, 0), Offset(x + 40, size.height), street);
    }
    for (var y = 40.0; y < size.height; y += 72) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y - 24), street);
    }
    canvas.drawCircle(
      Offset(size.width / 2, size.height * 0.36),
      10,
      Paint()..color = AppColors.deepTeal,
    );
  }

  @override
  bool shouldRepaint(_StreetPainter oldDelegate) => false;
}

// --------------------------------------------------------- adoption profile

enum AdoptionView {
  requestable,
  owner,
  closed,
  pending,
  blocked,
  saved,
  noBadges,
  unavailable,
  error,
}

/// See [vetListShows]. A saved listing differs only in the icon of its save
/// action; the tests check it apart.
const adoptionShows = {
  AdoptionView.requestable: ['Gửi yêu cầu nhận nuôi', longPetName],
  AdoptionView.owner: ['Đây là tin của bạn'],
  AdoptionView.closed: ['Đã có gia đình', 'Không còn nhận yêu cầu'],
  AdoptionView.pending: ['Đang xét duyệt', 'Không còn nhận yêu cầu'],
  AdoptionView.blocked: ['Chưa thể gửi yêu cầu'],
  AdoptionView.saved: ['Gửi yêu cầu nhận nuôi', longPetName],
  AdoptionView.noBadges: ['Chưa có thông tin xác minh.'],
  AdoptionView.unavailable: ['Không còn hồ sơ này'],
  AdoptionView.error: ['Chưa tải được hồ sơ'],
};

const _adoptionHero = 'test/fixtures/images/golden_retriever_hero_v1.png';

Future<void> pumpAdoptionProfile(
  WidgetTester tester,
  SmallScreen screen, {
  AdoptionView view = AdoptionView.requestable,
  List<String> traits = const ['Hiền lành', 'Thân thiện', 'Quấn người'],
}) async {
  final hero = FileImage(File(_adoptionHero));
  final source = FakeAdoptionUiSource(
    detail: uiAdoptionDetail(
      petName: longPetName,
      traits: traits,
      status: switch (view) {
        AdoptionView.closed => AdoptionListingStatus.adopted,
        AdoptionView.pending => AdoptionListingStatus.pending,
        _ => AdoptionListingStatus.available,
      },
      healthBadges: view == AdoptionView.noBadges
          ? const []
          : const ['Đã tiêm phòng', 'Đã tẩy giun'],
      verificationBadges: view == AdoptionView.noBadges
          ? const []
          : const ['Hồ sơ đã xác minh', 'Thông tin sức khỏe rõ ràng'],
      canRequest:
          view == AdoptionView.requestable || view == AdoptionView.saved,
      canManageListing: view == AdoptionView.owner,
    ),
    detailError: switch (view) {
      AdoptionView.error => StateError('offline'),
      AdoptionView.unavailable => const AdoptionApiException(
        'Hồ sơ này đã được gỡ hoặc không còn công khai.',
        statusCode: 404,
      ),
      _ => null,
    },
  );
  await pumpSmallScreen(
    tester,
    screen,
    AdoptionProfileScreen(
      listingId: adoptionListingId,
      heroImageProvider: hero,
    ),
    overrides: [
      adoptionSourceProvider.overrideWithValue(source),
      adoptionAccessTokenProvider.overrideWith((ref) async => 'token'),
      adoptionSavedListingStoreProvider.overrideWithValue(
        MemoryAdoptionSavedListingStore(
          view == AdoptionView.saved ? {adoptionListingId} : const {},
        ),
      ),
      adoptionShareSourceProvider.overrideWithValue(FakeAdoptionShareSource()),
    ],
    images: [hero],
  );
  // A load that fails with an exception is asked for again, with longer waits
  // each time, and the screen shows a skeleton until the last one has failed.
  if (view == AdoptionView.unavailable) {
    for (var second = 0; second < 60; second++) {
      if (find.text('Không còn hồ sơ này').evaluate().isNotEmpty) break;
      await tester.pump(const Duration(seconds: 1));
    }
  }
}
