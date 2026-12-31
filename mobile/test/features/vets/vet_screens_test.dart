import 'dart:async';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:pawmate_mobile/app/theme/app_theme.dart';
import 'package:pawmate_mobile/core/media/image_picker_service.dart';
import 'package:pawmate_mobile/core/widgets/pawmate_button.dart';
import 'package:pawmate_mobile/features/vets/application/vet_finder_session_provider.dart';
import 'package:pawmate_mobile/features/vets/application/vet_providers.dart';
import 'package:pawmate_mobile/features/vets/data/vet_api.dart';
import 'package:pawmate_mobile/features/vets/data/vet_share_service.dart';
import 'package:pawmate_mobile/features/vets/domain/vet_models.dart';
import 'package:pawmate_mobile/features/vets/presentation/vet_detail_screen.dart';
import 'package:pawmate_mobile/features/vets/presentation/vet_list_screen.dart';

import '../../test_support/ui_test_helpers.dart';
import '../../test_support/day115_capture.dart';

const _clinicWithoutDistrict = VetDetail(
  id: 'nt-1',
  name: 'Phòng khám Biển',
  city: 'Nha Trang',
  district: '',
  address: '395 Lê Hồng Phong',
  phone: '0931600366',
  services: [],
  seedRank: 1000,
  reviewCount: 0,
  readyForMap: false,
  openHours: [],
  photoUrls: [],
  source: VetSource(
    url: '',
    list: '',
    priorityTier: '',
    enrichmentStatus: '',
    selectionReason: '',
  ),
);

void main() {
  test('an unknown district leaves no gap in the address', () {
    expect(_clinicWithoutDistrict.areaLabel, 'Nha Trang');
    expect(
      _clinicWithoutDistrict.locationQuery,
      '395 Lê Hồng Phong, Nha Trang',
    );
    expect(
      _clinicWithoutDistrict.displaySummary,
      startsWith('Phòng khám tại Nha Trang.'),
    );
  });

  testWidgets('detail and list show only the city without a district', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 2000));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async => const VetSearchResult(
        items: [_clinicWithoutDistrict],
        total: 1,
        limit: 20,
      ),
      detailHandler: (_) async => _clinicWithoutDistrict,
      reviewHandler: (_) async => _reviewResult(),
    );
    Future<void> show(Widget home) async {
      await tester.pumpWidget(
        ProviderScope(
          key: UniqueKey(),
          overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
          child: MaterialApp(home: home),
        ),
      );
      await tester.pumpAndSettle();
    }

    await show(const VetDetailScreen(vetId: 'nt-1'));
    expect(find.text('395 Lê Hồng Phong\nNha Trang'), findsOneWidget);
    await show(const VetListScreen());
    expect(find.text('Nha Trang'), findsOneWidget);
  });

  testWidgets('the clinic filter offers all 12 cities', (tester) async {
    await setTestViewport(tester, size: const Size(390, 1400));
    final requests = <VetSearchRequest>[];
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          vetApiProvider.overrideWith(
            (ref) => _FakeVetApi(
              searchHandler: (request) async {
                requests.add(request);
                return const VetSearchResult(items: [], total: 0, limit: 20);
              },
              detailHandler: (_) async => throw UnimplementedError(),
            ),
          ),
        ],
        child: const MaterialApp(home: VetListScreen()),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byType(PopupMenuButton<String>));
    await tester.pumpAndSettle();
    expect(find.byType(PopupMenuItem<String>), findsNWidgets(17));
    await tester.tap(find.text('Đà Lạt'));
    await tester.pumpAndSettle();
    expect(requests.last.city, 'Đà Lạt');
  });

  testWidgets('list shows no distance or district the API did not send', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 1400));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async => const VetSearchResult(
        items: [
          VetSummary(
            id: 'hn-001',
            name: 'Phòng khám Hà Nội',
            city: 'Hà Nội',
            district: 'Tây Hồ',
            address: '83 Nghi Tàm',
            phone: '02471069906',
            services: ['Khám tổng quát'],
            seedRank: 1,
            reviewCount: 0,
            readyForMap: true,
          ),
        ],
        total: 1,
        limit: 20,
      ),
      detailHandler: (_) async => throw UnimplementedError(),
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: const MaterialApp(home: VetListScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Phòng khám Hà Nội'), findsOneWidget);
    expect(find.textContaining(RegExp(r'\d (km|m)$')), findsNothing);
    expect(find.textContaining('Quận 1'), findsNothing);
    expect(find.textContaining('Top #'), findsNothing);
    expect(find.text('Đang cập nhật vị trí...'), findsNothing);
  });

  testWidgets('detail says the distance is unknown when it is', (tester) async {
    await setTestViewport(tester, size: const Size(390, 2000));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async => throw UnimplementedError(),
      detailHandler: (_) async => _sampleVetDetail(),
      reviewHandler: (_) async => _reviewResult(),
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    final facts = find.byKey(const Key('vet-detail-quick-facts'));
    expect(
      find.descendant(of: facts, matching: find.text('Chưa rõ')),
      findsOneWidget,
    );
    expect(find.text('1.2 km'), findsNothing);
    expect(find.textContaining('Top #'), findsNothing);
    expect(find.text('Chưa có đánh giá'), findsOneWidget);
    expect(find.textContaining('Nguồn kiểm duyệt'), findsNothing);
    expect(find.text('Top local vet'), findsNothing);
  });

  for (final (width, scale) in [(320.0, 1.0), (390.0, 2.0)]) {
    testWidgets('BUG-057 the service fact is not cut short, '
        '${width.round()} text ${(scale * 100).round()}%', (tester) async {
      await setTestViewport(tester, size: Size(width, 2400));
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            vetApiProvider.overrideWith(
              (ref) => _FakeVetApi(
                searchHandler: (_) async => throw UnimplementedError(),
                detailHandler: (_) async =>
                    _sampleVetDetail(services: ['Khám tổng quát']),
                reviewHandler: (_) async => _reviewResult(),
              ),
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light(),
            builder: testTextScaleBuilder(scale),
            home: const VetDetailScreen(vetId: 'mochi-vet'),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final fact = find.descendant(
        of: find.byKey(const Key('vet-detail-quick-facts')),
        matching: find.text('Khám tổng quát'),
      );
      final paragraph = tester.renderObject<RenderParagraph>(
        find.descendant(of: fact, matching: find.byType(RichText)),
      );
      expect(paragraph.didExceedMaxLines, isFalse);
      expectNoFlutterOverflow(tester);
    });
  }

  testWidgets('detail shows the exact review count', (tester) async {
    await setTestViewport(tester, size: const Size(390, 2000));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async => throw UnimplementedError(),
      detailHandler: (_) async =>
          _sampleVetDetail(averageRating: 4, reviewCount: 1),
      reviewHandler: (_) async => _reviewResult(),
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('⭐ 4.0 (1)'), findsOneWidget);
  });

  testWidgets('renders backend-backed vet list result', (tester) async {
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async => const VetSearchResult(
        items: [
          VetSummary(
            id: 'petcare-elite',
            name: 'PetCare Elite',
            city: 'Hà Nội',
            district: 'Quận 1',
            address: '128 Nguyễn Huệ',
            phone: '0903 111 222',
            summary: 'Cấp cứu 24/7 và tiêm phòng định kỳ.',
            services: ['Cấp cứu 24/7', 'Tiêm phòng'],
            seedRank: 1,
            averageRating: 4.9,
            reviewCount: 124,
            is24h: true,
            isOpen: true,
            readyForMap: false,
          ),
        ],
        total: 1,
        limit: 20,
      ),
      detailHandler: (_) async => throw UnimplementedError(),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: const MaterialApp(home: VetListScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(
      find.bySemanticsLabel(RegExp('Ảnh đại diện thú cưng')),
      findsNothing,
      reason: 'The header must not show a sample pet as the user\'s own.',
    );
    expect(find.text('Tìm kiếm thú y...'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('PetCare Elite'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('PetCare Elite'), findsOneWidget);
    expect(find.text('★ 4.9'), findsOneWidget);
    expect(find.text('Tiêm phòng'), findsOneWidget);
    expect(find.text('(124 đánh giá)'), findsOneWidget);
    expect(find.text('Hà Nội • Quận 1'), findsOneWidget);
  });

  testWidgets('never labels a rendered fallback card as zero results', (
    tester,
  ) async {
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async => const VetSearchResult(
        items: [
          VetSummary(
            id: 'fallback-vet',
            name: 'Bệnh viện thú cưng Longkhanhpets.com',
            city: 'Hà Nội',
            district: 'Tây Hồ',
            address: '83 Nghi Tàm',
            phone: '02471069906',
            services: ['Khám tổng quát'],
            seedRank: 1,
            reviewCount: 0,
            isOpen: true,
            readyForMap: false,
          ),
        ],
        total: 0,
        limit: 20,
      ),
      detailHandler: (_) async => throw UnimplementedError(),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: const MaterialApp(home: VetListScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('1 Phòng khám'), findsOneWidget);
    expect(find.text('0 Phòng khám'), findsNothing);
    await tester.scrollUntilVisible(
      find.textContaining('Longkhanhpets'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.textContaining('Longkhanhpets'), findsOneWidget);
  });

  testWidgets('Vet List location settings opens the real permission flow', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(390, 844));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => throw UnimplementedError(),
    );
    final router = GoRouter(
      initialLocation: '/vets/list',
      routes: [
        GoRoute(path: '/vets/list', builder: (_, _) => const VetListScreen()),
        GoRoute(
          path: '/vets/map',
          builder: (_, _) => const Scaffold(
            body: SizedBox(key: Key('vet-map-location-flow-target')),
          ),
        ),
      ],
    );
    addTearDown(router.dispose);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: MaterialApp.router(
          theme: AppTheme.light(),
          routerConfig: router,
        ),
      ),
    );
    await tester.pumpAndSettle();

    final enableLocation = find.byKey(const Key('vet-list-enable-location'));
    await tester.ensureVisible(enableLocation);
    await tester.pumpAndSettle();
    await tester.tap(enableLocation);
    await tester.pumpAndSettle();

    expect(
      find.byKey(const Key('vet-map-location-flow-target')),
      findsOneWidget,
    );
  });

  testWidgets('restores the shared map dataset when entering the vet list', (
    tester,
  ) async {
    final container = ProviderContainer();
    addTearDown(container.dispose);
    container
        .read(vetFinderSessionProvider.notifier)
        .storeDataset(
          items: const [
            VetSummary(
              id: 'cached-vet',
              name: 'Cached Paws Clinic',
              city: 'TP Hồ Chí Minh',
              district: 'Quận 1',
              address: '10 Đồng Khởi',
              phone: '0903 999 888',
              services: ['Khám tổng quát'],
              seedRank: 1,
              averageRating: 4.8,
              reviewCount: 42,
              isOpen: true,
              readyForMap: true,
            ),
          ],
          total: 1,
          source: VetFinderDatasetSource.nearby,
        );

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(home: VetListScreen()),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.text('Cached Paws Clinic'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Cached Paws Clinic'), findsOneWidget);
    expect(find.text('1 Phòng khám'), findsOneWidget);
  });

  testWidgets(
    'renders v0.27 vet list shell on mobile viewport without overflow',
    (tester) async {
      await setTestViewport(tester, size: const Size(390, 844));
      final fakeApi = _FakeVetApi(
        searchHandler: (_) async => const VetSearchResult(
          items: [
            VetSummary(
              id: 'dr-minh-tran',
              name: 'Dr. Minh Tran',
              city: 'Hà Nội',
              district: 'Quận 1',
              address: '125 Nguyễn Huệ, Phường Bến Nghé',
              phone: '0903 111 222',
              summary: 'Tiêm phòng và cấp cứu.',
              services: ['Tiêm phòng', 'Phẫu thuật', 'Cấp cứu 24/7'],
              seedRank: 1,
              averageRating: 4.9,
              reviewCount: 124,
              is24h: true,
              isOpen: true,
              readyForMap: true,
              distanceMeters: 1200,
            ),
          ],
          total: 12,
          limit: 20,
        ),
        detailHandler: (_) async => throw UnimplementedError(),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
          child: MaterialApp(
            theme: AppTheme.light(),
            builder: testTextScaleBuilder(1.1),
            home: const VetListScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('PawMate'), findsOneWidget);
      expect(find.text('Tìm kiếm thú y...'), findsOneWidget);
      expect(find.text('Gần nhất'), findsNothing);
      expect(find.text('Tất cả'), findsOneWidget);
      expect(find.text('24/7'), findsWidgets);
      expect(find.text('Đang mở'), findsWidgets);
      expect(find.text('Xem trên bản đồ'), findsOneWidget);
      expect(find.text('12 Phòng khám'), findsOneWidget);
      expect(find.text('Tìm phòng khám gần bạn'), findsOneWidget);
      final searchShell = tester.getSize(
        find.byKey(const Key('vet-list-search-shell')),
      );
      expect(searchShell.height, greaterThanOrEqualTo(48));
      expect(searchShell.height, lessThanOrEqualTo(52));
      final firstCard = tester.getSize(
        find.byKey(const Key('vet-list-card-dr-minh-tran')),
      );
      expect(
        firstCard.height,
        lessThanOrEqualTo(256),
        reason: 'The card may grow at text scale 1.1 but must stay compact.',
      );
      expectNoFlutterOverflow(tester);
    },
  );

  testWidgets('vet list is overflow-free on compact large text', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(360, 800));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async => const VetSearchResult(
        items: [
          VetSummary(
            id: 'long-clinic',
            name:
                'Longkhanhpets.com Specialist Hospital And Vaccination Center',
            city: 'Ha Noi',
            district: 'Tay Ho',
            address: '83 Nghi Tam',
            phone: '02471069906',
            summary: 'General care, vaccination, and pet wellness counseling.',
            services: [
              'General consultation',
              'Vaccination',
              'Pet wellness counseling',
            ],
            seedRank: 1,
            averageRating: 4.6,
            reviewCount: 42,
            is24h: false,
            isOpen: true,
            readyForMap: false,
          ),
        ],
        total: 1,
        limit: 20,
      ),
      detailHandler: (_) async => throw UnimplementedError(),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: testTextScaleBuilder(2),
          home: const VetListScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(VetListScreen), findsOneWidget);
    final longClinic = find.textContaining('Longkhanhpets');
    await tester.scrollUntilVisible(
      longClinic,
      220,
      scrollable: find.byType(Scrollable).first,
    );
    expect(longClinic, findsOneWidget);
    expectNoFlutterOverflow(tester);
  });

  testWidgets(
    'P1-09 keeps the real search field above the keyboard at narrow large text',
    (tester) async {
      await setTestViewport(tester, size: const Size(320, 568));
      final fakeApi = _FakeVetApi(
        searchHandler: (_) async => const VetSearchResult(
          items: [
            VetSummary(
              id: 'ime-vet',
              name: 'Phòng khám PawMate',
              city: 'TP Hồ Chí Minh',
              district: 'Quận 1',
              address: '1 Nguyễn Huệ',
              phone: '0903000000',
              services: ['Khám tổng quát'],
              seedRank: 1,
              reviewCount: 1,
              isOpen: true,
              readyForMap: false,
            ),
          ],
          total: 1,
          limit: 20,
        ),
        detailHandler: (_) async => throw UnimplementedError(),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
          child: MaterialApp(
            theme: AppTheme.light(),
            builder: testTextScaleBuilder(2),
            home: const VetListScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final searchField = find.byKey(const Key('vet-list-search-field'));
      await tester.tap(searchField);
      await setKeyboardInset(tester, bottom: 300);
      await tester.enterText(searchField, 'PawMate');
      await tester.pumpAndSettle();

      final visibleBottom = 568 - 300;
      final fieldRect = tester.getRect(searchField);
      expect(fieldRect.bottom, lessThanOrEqualTo(visibleBottom));
      expect(fieldRect.height, greaterThanOrEqualTo(48));
      expectNoFlutterOverflow(tester);
    },
  );

  testWidgets('renders empty state when search has no results', (tester) async {
    await setTestViewport(tester, size: const Size(320, 568));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => throw UnimplementedError(),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: testTextScaleBuilder(2),
          home: const VetListScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.text('Chưa có phòng khám phù hợp'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Chưa có phòng khám phù hợp'), findsOneWidget);
    expect(
      find.textContaining('Thử đổi từ khóa', findRichText: true),
      findsOneWidget,
    );
    expectNoFlutterOverflow(tester);
  });

  testWidgets('renders error state when search request fails', (tester) async {
    await setTestViewport(tester, size: const Size(320, 568));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          throw const VetApiException('Vet list failed'),
      detailHandler: (_) async => throw UnimplementedError(),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: testTextScaleBuilder(2),
          home: const VetListScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.text('Vet list failed'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Vet list failed'), findsOneWidget);
    final retryButton = find.byKey(const Key('vet-list-retry-button'));
    await tester.ensureVisible(retryButton);
    await tester.pumpAndSettle();
    expect(retryButton, findsOneWidget);
    expect(tester.getSize(retryButton).height, greaterThanOrEqualTo(48));
    expectNoFlutterOverflow(tester);
  });

  testWidgets('renders vet detail with fallback opening note', (tester) async {
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(),
      reviewHandler: (_) async =>
          _reviewResult(items: [_sampleReview(helpfulCount: 2)]),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.text('Đánh giá gần đây'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Đánh giá gần đây'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.textContaining('Giờ mở cửa có thể thay đổi'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.textContaining('Giờ mở cửa có thể thay đổi'), findsOneWidget);
  });

  testWidgets('P1-10 opens one native share action for the public clinic', (
    tester,
  ) async {
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(),
      reviewHandler: (_) async => _reviewResult(),
    );
    final shareSource = _PendingVetShareSource();

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          vetApiProvider.overrideWith((ref) => fakeApi),
          vetShareSourceProvider.overrideWithValue(shareSource),
        ],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('vet-detail-share')));
    await tester.pump();

    expect(shareSource.calls, 1);
    expect(shareSource.lastVet?.id, 'mochi-vet');
    expect(shareSource.lastOrigin, isNotNull);
    expect(
      tester
          .widget<IconButton>(find.byKey(const Key('vet-detail-share')))
          .onPressed,
      isNull,
    );
    expect(
      find.text('Đã sao chép thông tin phòng khám để chia sẻ.'),
      findsNothing,
    );

    shareSource.complete();
    await tester.pumpAndSettle();
  });

  testWidgets('P1-10 recovers when the native share action fails', (
    tester,
  ) async {
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(),
      reviewHandler: (_) async => _reviewResult(),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          vetApiProvider.overrideWith((ref) => fakeApi),
          vetShareSourceProvider.overrideWithValue(_FailingVetShareSource()),
        ],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byKey(const Key('vet-detail-share')));
    await tester.pumpAndSettle();

    expect(
      find.text('Chưa thể mở bảng chia sẻ. Vui lòng thử lại.'),
      findsOneWidget,
    );
    expect(
      tester
          .widget<IconButton>(find.byKey(const Key('vet-detail-share')))
          .onPressed,
      isNotNull,
    );
  });

  testWidgets(
    'renders compact Chocomint vet detail shell without CTA overlap',
    (tester) async {
      await setTestViewport(tester, size: const Size(390, 844));
      final fakeApi = _FakeVetApi(
        searchHandler: (_) async =>
            const VetSearchResult(items: [], total: 0, limit: 20),
        detailHandler: (_) async => _sampleVetDetail(
          name: 'PetHome Q7',
          city: 'Thành phố Hồ Chí Minh',
          district: 'Phú Mỹ',
          address: '120 Nguyễn Lương Bằng, Quận 7',
          services: const ['Tiêm phòng', 'Cấp cứu', 'Khám tổng quát'],
          reviewCount: 120,
          averageRating: 4.8,
          is24h: true,
          isOpen: true,
        ),
        reviewHandler: (_) async =>
            _reviewResult(items: [_sampleReview(helpfulCount: 2)]),
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
          child: MaterialApp(
            theme: AppTheme.light(),
            builder: testTextScaleBuilder(1.1),
            home: const VetDetailScreen(vetId: 'pethome-q7'),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('PawMate'), findsOneWidget);
      expect(find.text('PetHome Q7'), findsOneWidget);
      expect(find.textContaining('4.8 (120)'), findsOneWidget);
      // D124 TB-003: each detail section is a lazily built list item.
      await tester.scrollUntilVisible(
        find.text('Dịch vụ cung cấp'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('Dịch vụ cung cấp'), findsOneWidget);
      expect(find.text('Tiêm phòng'), findsWidgets);
      expect(find.text('Chỉ đường'), findsOneWidget);
      expect(find.text('Gọi ngay'), findsOneWidget);
      for (final label in ['Chỉ đường', 'Gọi ngay']) {
        final paragraph = tester.renderObject<RenderParagraph>(
          find.text(label),
        );
        expect(
          paragraph.didExceedMaxLines,
          isFalse,
          reason: '$label must remain fully legible in the fixed CTA bar',
        );
      }
      final directions = find.bySemanticsLabel('Chỉ đường');
      final callNow = find.bySemanticsLabel('Gọi ngay');
      expect(directions, findsOneWidget);
      expect(callNow, findsOneWidget);
      expect(tester.getSize(directions).height, greaterThanOrEqualTo(48));
      expect(tester.getSize(callNow).height, greaterThanOrEqualTo(48));
      expect(tester.getRect(callNow).bottom, lessThanOrEqualTo(844));
      expectNoFlutterOverflow(tester);
    },
  );

  testWidgets('vet detail is overflow-free on compact large text', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(360, 800));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(
        name: 'Longkhanhpets.com Specialist Hospital And Vaccination Center',
        address: '83 Nghi Tam, Tay Ho, Ha Noi, second floor reception',
        services: const [
          'General consultation',
          'Vaccination',
          'Pet wellness counseling',
          'Open until 20:00',
        ],
        reviewCount: 42,
        averageRating: 4.6,
      ),
      reviewHandler: (_) async =>
          _reviewResult(items: [_sampleReview(helpfulCount: 2)]),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: testTextScaleBuilder(2),
          home: const VetDetailScreen(vetId: 'long-clinic'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final title = find.text(
      'Longkhanhpets.com Specialist Hospital And Vaccination Center',
    );
    expect(title, findsOneWidget);
    expect(
      tester.renderObject<RenderParagraph>(title).didExceedMaxLines,
      isFalse,
      reason: 'Visible clinic title must not ellipsize at text scale 2.0',
    );
    final address = find.text(
      '83 Nghi Tam, Tay Ho, Ha Noi, second floor reception\nHải Châu, Đà Nẵng',
    );
    // D124 TB-003: the address card is its own lazily built list item.
    await tester.scrollUntilVisible(
      address,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(address, findsOneWidget);
    expect(
      tester.renderObject<RenderParagraph>(address).didExceedMaxLines,
      isFalse,
      reason: 'Visible clinic address must not ellipsize at text scale 2.0',
    );

    await tester.scrollUntilVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(
      find.byKey(const Key('vet-detail-write-review-button')),
      findsOneWidget,
    );
    expectNoFlutterOverflow(tester);
  });

  testWidgets('submits write review with auth token after rating validation', (
    tester,
  ) async {
    CreateVetReviewInput? submittedInput;
    String? submittedVetId;
    String? submittedAccessToken;

    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async =>
          _sampleVetDetail(services: const ['Tiêm phòng', 'Khám tổng quát']),
      reviewHandler: (_) async => _reviewResult(),
      createReviewHandler: (vetId, input, accessToken) async {
        submittedVetId = vetId;
        submittedInput = input;
        submittedAccessToken = accessToken;
        return _sampleReview(id: 'created-review', rating: input.rating);
      },
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          vetApiProvider.overrideWith((ref) => fakeApi),
          vetReviewAccessTokenProvider.overrideWith(
            (ref) async => 'review-token',
          ),
        ],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('vet-detail-write-review-button')));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.byKey(const Key('write-review-submit')));
    await tester.pumpAndSettle();
    expect(
      tester.getSize(find.byKey(const Key('write-review-submit'))).height,
      greaterThanOrEqualTo(48),
    );
    await tester.tap(find.byKey(const Key('write-review-submit')));
    await tester.pump();
    expect(find.byKey(const Key('write-review-error')), findsOneWidget);
    expect(find.text('Vui lòng chọn số sao trước khi gửi.'), findsOneWidget);
    expect(
      find.text('Đánh giá của bạn sẽ được hiển thị công khai sau khi gửi.'),
      findsOneWidget,
    );
    expect(find.text('Lý do thăm khám'), findsOneWidget);

    await tester.ensureVisible(find.byKey(const Key('write-review-star-5')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('write-review-star-5')));
    await tester.ensureVisible(find.byKey(const Key('write-review-submit')));
    await tester.tap(find.byKey(const Key('write-review-submit')));
    await tester.pump();
    expect(find.text('Vui lòng nhập nội dung đánh giá.'), findsOneWidget);

    await tester.enterText(
      find.byKey(const Key('write-review-body-field')),
      'Bác sĩ tư vấn rất kỹ và theo dõi sau tiêm.',
    );
    await tester.ensureVisible(find.byKey(const Key('write-review-submit')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('write-review-submit')));
    await tester.pumpAndSettle();

    expect(submittedVetId, 'mochi-vet');
    expect(submittedAccessToken, 'review-token');
    expect(submittedInput?.rating, 5);
    expect(submittedInput?.title, 'Khám tổng quát');
    expect(submittedInput?.body, 'Bác sĩ tư vấn rất kỹ và theo dõi sau tiêm.');
    expect(find.text('Đánh giá đã được gửi thành công.'), findsOneWidget);
  });

  test('serializes review photo upload payload and result', () {
    const input = UploadReviewPhotoInput(
      fileName: 'review.png',
      contentType: 'image/png',
      base64Data: 'abc123',
    );
    expect(input.toJson(), {
      'fileName': 'review.png',
      'contentType': 'image/png',
      'base64Data': 'abc123',
    });

    final result = UploadReviewPhotoResult.fromJson({
      'url': 'https://cdn.pawmate.test/reviews/review.png',
      'path': 'vet/user/review.png',
      'contentType': 'image/png',
      'sizeBytes': 68,
      'storage': 'supabase',
    });
    expect(result.url, 'https://cdn.pawmate.test/reviews/review.png');
    expect(result.storage, 'supabase');
  });

  testWidgets('keeps write review sheet open on duplicate review error', (
    tester,
  ) async {
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(),
      reviewHandler: (_) async => _reviewResult(),
      createReviewHandler: (_, _, _) async => throw const VetApiException(
        'Bạn đã đánh giá phòng khám này rồi.',
        code: 'REVIEW_001',
        statusCode: 409,
      ),
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          vetApiProvider.overrideWith((ref) => fakeApi),
          vetReviewAccessTokenProvider.overrideWith(
            (ref) async => 'review-token',
          ),
        ],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('vet-detail-write-review-button')));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byKey(const Key('write-review-star-4')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('write-review-star-4')));
    await tester.enterText(
      find.byKey(const Key('write-review-body-field')),
      'Review thứ hai cần bị backend chặn lại.',
    );
    await tester.ensureVisible(find.byKey(const Key('write-review-submit')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('write-review-submit')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('write-review-submit')), findsOneWidget);
    expect(find.text('Bạn đã đánh giá phòng khám này rồi.'), findsOneWidget);
  });

  testWidgets('write review sheet remains usable with keyboard open', (
    tester,
  ) async {
    CreateVetReviewInput? submittedInput;
    String? submittedAccessToken;
    await setTestViewport(tester, size: const Size(320, 568));
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(),
      reviewHandler: (_) async => _reviewResult(),
      createReviewHandler: (_, input, accessToken) async {
        submittedInput = input;
        submittedAccessToken = accessToken;
        return _sampleReview(id: 'keyboard-review', rating: input.rating);
      },
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          vetApiProvider.overrideWith((ref) => fakeApi),
          vetReviewAccessTokenProvider.overrideWith(
            (ref) async => 'review-token',
          ),
        ],
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: testTextScaleBuilder(2),
          home: const VetDetailScreen(vetId: 'mochi-vet'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('vet-detail-write-review-button')));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.byKey(const Key('write-review-star-5')));
    await tester.tap(find.byKey(const Key('write-review-star-5')));
    await tester.ensureVisible(
      find.byKey(const Key('write-review-body-field')),
    );
    await tester.tap(find.byKey(const Key('write-review-body-field')));
    await setKeyboardInset(tester, bottom: 300);
    await tester.enterText(
      find.byKey(const Key('write-review-body-field')),
      'Keyboard open review body remains scrollable.',
    );
    await tester.ensureVisible(find.byKey(const Key('write-review-submit')));
    expect(find.byKey(const Key('write-review-public-warning')), findsNothing);
    final semantics = tester.ensureSemantics();
    expect(
      find.bySemanticsLabel(
        'Đánh giá của bạn sẽ được hiển thị công khai sau khi gửi.',
      ),
      findsOneWidget,
    );
    semantics.dispose();
    expect(
      tester.getSize(find.byKey(const Key('write-review-submit'))).height,
      greaterThanOrEqualTo(48),
    );
    expectNoFlutterOverflow(tester);

    await tester.tap(find.byKey(const Key('write-review-submit')));
    await tester.pumpAndSettle();

    expect(submittedAccessToken, 'review-token');
    expect(submittedInput?.rating, 5);
    expect(
      submittedInput?.body,
      'Keyboard open review body remains scrollable.',
    );
  });

  testWidgets(
    'ST-16 keeps a failed review photo retry-ready at narrow large text',
    (tester) async {
      await setTestViewport(tester, size: const Size(320, 568));
      await tester.runAsync(loadPawMateTestFonts);
      var uploadAttempts = 0;
      var failedFileAttempts = 0;
      var createAttempts = 0;
      final uploadedFileNames = <String>[];
      CreateVetReviewInput? submittedReview;
      final fakeApi = _FakeVetApi(
        searchHandler: (_) async =>
            const VetSearchResult(items: [], total: 0, limit: 20),
        detailHandler: (_) async => _sampleVetDetail(),
        reviewHandler: (_) async => _reviewResult(),
        uploadReviewHandler: (_, input, _) async {
          uploadAttempts += 1;
          // XFile.name uses the host separator. Keep the fixture portable
          // between Windows and POSIX runners instead of comparing a path.
          final fileName = input.fileName.split(RegExp(r'[/\\]')).last;
          uploadedFileNames.add(fileName);
          if (fileName == 'login_vet_dog.png' && ++failedFileAttempts == 1) {
            throw const VetApiException(
              'Không thể tải ảnh đánh giá. Vui lòng thử lại.',
              code: 'UPLOAD_RETRYABLE',
              statusCode: 503,
            );
          }
          return UploadReviewPhotoResult(
            url: 'https://cdn.pawmate.test/reviews/$fileName',
            path: 'reviews/$fileName',
            contentType: 'image/png',
            sizeBytes: 4,
            storage: 'local',
          );
        },
        createReviewHandler: (_, input, _) async {
          createAttempts += 1;
          submittedReview = input;
          return _sampleReview(id: 'retry-review', rating: input.rating);
        },
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            vetApiProvider.overrideWith((ref) => fakeApi),
            vetReviewAccessTokenProvider.overrideWith(
              (ref) async => 'review-token',
            ),
            imagePickerProvider.overrideWith(
              (ref) => _SequenceFakeImagePicker([
                XFile.fromData(
                  Uint8List.fromList(const [137, 80, 78, 71]),
                  mimeType: 'image/png',
                  path: 'assets/images/auth/register_dog.png',
                ),
                XFile.fromData(
                  Uint8List.fromList(const [137, 80, 78, 71]),
                  mimeType: 'image/png',
                  path: 'assets/images/auth/login_vet_dog.png',
                ),
              ]),
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light(),
            builder: testTextScaleBuilder(2),
            home: const VetDetailScreen(vetId: 'mochi-vet'),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final writeReview = find.byKey(
        const Key('vet-detail-write-review-button'),
      );
      const safeTapBottom = 444.0;
      await tester.scrollUntilVisible(
        writeReview,
        520,
        maxScrolls: 20,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(writeReview);
      await tester.pumpAndSettle();
      if (tester.getRect(writeReview).bottom > safeTapBottom) {
        await tester.drag(find.byType(Scrollable).first, const Offset(0, -360));
        await tester.pumpAndSettle();
      }
      expect(
        tester.getRect(writeReview).bottom,
        lessThanOrEqualTo(safeTapBottom),
      );
      await tester.tap(writeReview);
      await tester.pumpAndSettle();

      await tester.ensureVisible(find.byKey(const Key('write-review-star-5')));
      tester
          .widget<IconButton>(find.byKey(const Key('write-review-star-5')))
          .onPressed!
          .call();
      await tester.pumpAndSettle();
      final photoAction = find.byKey(const Key('write-review-add-photo'));
      await tester.ensureVisible(photoAction);
      await tester.tap(photoAction);
      await tester.pumpAndSettle();
      expect(
        find.byKey(const Key('write-review-remove-photo-0')),
        findsOneWidget,
      );
      await tester.tap(photoAction);
      await tester.pumpAndSettle();
      expect(
        find.byKey(const Key('write-review-remove-photo-1')),
        findsOneWidget,
      );

      final body = find.byKey(const Key('write-review-body-field'));
      await tester.ensureVisible(body);
      await tester.tap(body);
      await tester.enterText(body, 'Ảnh đánh giá được giữ lại để tải lại.');
      expect(
        tester.widget<TextFormField>(body).controller?.text,
        'Ảnh đánh giá được giữ lại để tải lại.',
      );
      await setKeyboardInset(tester, bottom: 300);
      final submit = find.byKey(const Key('write-review-submit'));
      await tester.ensureVisible(submit);
      // PawMateButton exposes a VoidCallback, but the review submit handler
      // is async. Await the concrete handler rather than relying on an
      // arbitrary timer before asserting the error-recovery state.
      final firstSubmit =
          tester.widget<PawMateButton>(submit).onPressed!
              as Future<void> Function();
      await firstSubmit();
      await tester.pump();

      expect(find.byKey(const Key('write-review-error')), findsOneWidget);
      expect(uploadAttempts, 2);
      expect(uploadedFileNames, ['register_dog.png', 'login_vet_dog.png']);
      expect(
        find.text('Không thể tải ảnh đánh giá. Vui lòng thử lại.'),
        findsOneWidget,
      );
      expect(
        find.byKey(const Key('write-review-remove-photo-0')),
        findsOneWidget,
      );
      final semantics = tester.ensureSemantics();
      expect(find.bySemanticsLabel('Ảnh đánh giá tải lên lỗi'), findsOneWidget);
      semantics.dispose();
      expect(
        find.byKey(const Key('write-review-replace-failed-photo')),
        findsOneWidget,
      );
      expect(find.text('Tải lại ảnh và gửi đánh giá'), findsOneWidget);
      expectNoFlutterOverflow(tester);
      await tester.ensureVisible(find.byKey(const Key('write-review-error')));
      await tester.pumpAndSettle();
      final errorRect = tester.getRect(
        find.byKey(const Key('write-review-error')),
      );
      final submitRect = tester.getRect(submit);
      expect(
        find.byKey(const Key('write-review-error')).hitTestable(),
        findsOneWidget,
        reason:
            'Error text must be painted inside the active visible scroll viewport',
      );
      expect(errorRect.top, greaterThanOrEqualTo(0));
      expect(
        errorRect.bottom,
        lessThanOrEqualTo(submitRect.top),
        reason:
            'Error must be visible in the form viewport above the lifted footer, not hidden by duplicate IME padding',
      );
      await captureDay115(tester, 'ST-16');

      await tester.ensureVisible(submit);
      final retrySubmit =
          tester.widget<PawMateButton>(submit).onPressed!
              as Future<void> Function();
      await retrySubmit();
      await tester.pump();

      // The first photo uploaded before the second failed. Retry must retain
      // that completed URL and send only the failed image again.
      expect(uploadAttempts, 3);
      expect(uploadedFileNames, [
        'register_dog.png',
        'login_vet_dog.png',
        'login_vet_dog.png',
      ]);
      expect(createAttempts, 1);
      expect(submittedReview?.photoUrls, [
        'https://cdn.pawmate.test/reviews/register_dog.png',
        'https://cdn.pawmate.test/reviews/login_vet_dog.png',
      ]);
    },
  );

  testWidgets('toggles helpful and reports latest review with auth token', (
    tester,
  ) async {
    String? helpfulReviewId;
    String? helpfulAccessToken;
    String? reportReviewId;
    String? reportReason;
    String? reportDescription;
    String? reportAccessToken;

    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(reviewCount: 1),
      reviewHandler: (_) async =>
          _reviewResult(items: [_sampleReview(helpfulCount: 2)]),
      helpfulHandler: (reviewId, accessToken) async {
        helpfulReviewId = reviewId;
        helpfulAccessToken = accessToken;
        return VetReviewHelpfulResult(
          reviewId: reviewId,
          helpfulCount: 3,
          hasVoted: true,
        );
      },
      reportHandler: (reviewId, reason, description, accessToken) async {
        reportReviewId = reviewId;
        reportReason = reason;
        reportDescription = description;
        reportAccessToken = accessToken;
        return VetReviewReportResult(
          reportId: 'report-1',
          reviewId: reviewId,
          reportCount: 1,
          reviewStatus: 'visible',
        );
      },
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          vetApiProvider.overrideWith((ref) => fakeApi),
          vetReviewAccessTokenProvider.overrideWith(
            (ref) async => 'review-token',
          ),
        ],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.byKey(const Key('review-helpful-button')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.ensureVisible(find.byKey(const Key('review-helpful-button')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('review-helpful-button')));
    await tester.pumpAndSettle();

    expect(helpfulReviewId, 'review-1');
    expect(helpfulAccessToken, 'review-token');

    await tester.ensureVisible(find.byKey(const Key('review-report-button')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('review-report-button')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('report-reason-false_information')));
    await tester.enterText(
      find.byKey(const Key('report-description-field')),
      'Thông tin trong review không đúng trải nghiệm thực tế.',
    );
    await tester.tap(find.byKey(const Key('report-review-submit')));
    await tester.pumpAndSettle();

    expect(reportReviewId, 'review-1');
    expect(reportReason, 'false_information');
    expect(
      reportDescription,
      'Thông tin trong review không đúng trải nghiệm thực tế.',
    );
    expect(reportAccessToken, 'review-token');
    expect(find.text('Báo cáo đã được gửi.'), findsOneWidget);
  });

  testWidgets(
    'report review sheet remains usable with large text and keyboard on a narrow phone',
    (tester) async {
      String? reportReason;
      String? reportDescription;
      await setTestViewport(tester, size: const Size(320, 568));
      final fakeApi = _FakeVetApi(
        searchHandler: (_) async =>
            const VetSearchResult(items: [], total: 0, limit: 20),
        detailHandler: (_) async => _sampleVetDetail(reviewCount: 1),
        reviewHandler: (_) async =>
            _reviewResult(items: [_sampleReview(helpfulCount: 2)]),
        reportHandler: (_, reason, description, _) async {
          reportReason = reason;
          reportDescription = description;
          return const VetReviewReportResult(
            reportId: 'report-1',
            reviewId: 'review-1',
            reportCount: 1,
            reviewStatus: 'visible',
          );
        },
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            vetApiProvider.overrideWith((ref) => fakeApi),
            vetReviewAccessTokenProvider.overrideWith(
              (ref) async => 'review-token',
            ),
          ],
          child: MaterialApp(
            theme: AppTheme.light(),
            builder: testTextScaleBuilder(2),
            home: const VetDetailScreen(vetId: 'mochi-vet'),
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.scrollUntilVisible(
        find.byKey(const Key('review-report-button')),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.ensureVisible(find.byKey(const Key('review-report-button')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('review-report-button')));
      await tester.pumpAndSettle();

      await tester.tap(
        find.byKey(const Key('report-reason-false_information')),
      );
      final descriptionField = find.byKey(
        const Key('report-description-field'),
      );
      await tester.ensureVisible(descriptionField);
      await tester.pumpAndSettle();
      await tester.tap(descriptionField);
      await setKeyboardInset(tester, bottom: 300);
      await tester.enterText(
        descriptionField,
        'Keyboard open report remains scrollable.',
      );
      await tester.ensureVisible(find.byKey(const Key('report-review-submit')));
      expectNoFlutterOverflow(tester);

      await tester.tap(find.byKey(const Key('report-review-submit')));
      await tester.pumpAndSettle();

      expect(reportReason, 'false_information');
      expect(reportDescription, 'Keyboard open report remains scrollable.');
    },
  );

  testWidgets('D115 UX-27 empty reviews open creation without load more', (
    tester,
  ) async {
    await setTestViewport(tester, size: const Size(320, 568));
    await tester.runAsync(loadPawMateTestFonts);
    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async => _sampleVetDetail(reviewCount: 0),
      reviewRequestHandler: (_, request) async =>
          _reviewResult(items: [], total: 0),
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: MaterialApp(
          theme: AppTheme.light(),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: TextScaler.linear(2)),
            child: child!,
          ),
          home: const VetDetailScreen(vetId: 'mochi-vet'),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final open = find.byKey(const Key('review-list-open-button'));
    expect(find.byType(Scrollable), findsWidgets);
    // D124 TB-003: detail sections are lazily built list items.
    await tester.scrollUntilVisible(
      find.byKey(const Key('vet-detail-write-review-button')),
      220,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(
      open,
      220,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    expect(open, findsOneWidget);
    await tester.scrollUntilVisible(
      open,
      220,
      scrollable: find.byType(Scrollable).first,
      maxScrolls: 50,
    );
    await tester.ensureVisible(open);
    await tester.pumpAndSettle();
    await tester.tap(open);
    await tester.pumpAndSettle();
    final create = find.widgetWithText(PawMateButton, 'Viết đánh giá đầu tiên');
    expect(create, findsOneWidget);
    expect(find.byKey(const Key('review-load-more-button')), findsNothing);
    await captureDay115(tester, 'UX-27-top');
    await tester.ensureVisible(create);
    await tester.pumpAndSettle();
    await captureDay115(tester, 'UX-27');
    await tester.tap(create);
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('write-review-body-field')), findsOneWidget);
    expectNoFlutterOverflow(tester);
  });

  testWidgets('opens review list sheet and loads next cursor page', (
    tester,
  ) async {
    final requestedCursors = <String?>[];
    final firstPageReview = _sampleReview(
      id: 'review-1',
      title: 'Trang đầu tốt',
      body: 'Review đầu tiên hiển thị trong sheet danh sách.',
    );
    final secondPageReview = _sampleReview(
      id: 'review-2',
      rating: 4,
      title: 'Trang hai tốt',
      body: 'Review trang tiếp theo được tải bằng cursor.',
    );

    final fakeApi = _FakeVetApi(
      searchHandler: (_) async =>
          const VetSearchResult(items: [], total: 0, limit: 20),
      detailHandler: (_) async =>
          _sampleVetDetail(reviewCount: 2, averageRating: 4.5),
      reviewRequestHandler: (_, request) async {
        requestedCursors.add(request.cursor);
        if (request.cursor == 'cursor-2') {
          return _reviewResult(items: [secondPageReview], total: 2);
        }

        return _reviewResult(
          items: [firstPageReview],
          nextCursor: 'cursor-2',
          total: 2,
        );
      },
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [vetApiProvider.overrideWith((ref) => fakeApi)],
        child: const MaterialApp(home: VetDetailScreen(vetId: 'mochi-vet')),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.byKey(const Key('rating-row-5')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.byKey(const Key('rating-row-5')), findsOneWidget);

    await tester.ensureVisible(
      find.byKey(const Key('review-list-open-button')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('review-list-open-button')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('review-list-item-review-1')), findsOneWidget);
    expect(find.textContaining('Trang đầu tốt'), findsWidgets);

    await tester.tap(find.byKey(const Key('review-load-more-button')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('review-list-item-review-2')), findsOneWidget);
    expect(find.textContaining('Trang hai tốt'), findsOneWidget);
    expect(requestedCursors, [null, 'cursor-2']);
  });
}

typedef _CreateReviewHandler =
    Future<VetReview> Function(
      String vetId,
      CreateVetReviewInput input,
      String accessToken,
    );
typedef _UploadReviewPhotoHandler =
    Future<UploadReviewPhotoResult> Function(
      String vetId,
      UploadReviewPhotoInput input,
      String accessToken,
    );
typedef _HelpfulHandler =
    Future<VetReviewHelpfulResult> Function(
      String reviewId,
      String accessToken,
    );
typedef _ReportHandler =
    Future<VetReviewReportResult> Function(
      String reviewId,
      String reason,
      String? description,
      String accessToken,
    );
typedef _ReviewRequestHandler =
    Future<VetReviewResult> Function(
      String vetId,
      VetReviewListRequest request,
    );

class _SequenceFakeImagePicker extends ImagePicker {
  _SequenceFakeImagePicker(this.photos);

  final List<XFile> photos;
  var _nextPhotoIndex = 0;

  @override
  Future<XFile?> pickImage({
    required ImageSource source,
    double? maxWidth,
    double? maxHeight,
    int? imageQuality,
    CameraDevice preferredCameraDevice = CameraDevice.rear,
    bool requestFullMetadata = true,
  }) async {
    if (_nextPhotoIndex >= photos.length) {
      return null;
    }
    return photos[_nextPhotoIndex++];
  }
}

class _PendingVetShareSource implements VetShareSource {
  final _completer = Completer<void>();
  int calls = 0;
  VetDetail? lastVet;
  Rect? lastOrigin;

  @override
  Future<void> shareVet(VetDetail vet, {required Rect sharePositionOrigin}) {
    calls += 1;
    lastVet = vet;
    lastOrigin = sharePositionOrigin;
    return _completer.future;
  }

  void complete() => _completer.complete();
}

class _FailingVetShareSource implements VetShareSource {
  @override
  Future<void> shareVet(VetDetail vet, {required Rect sharePositionOrigin}) =>
      Future<void>.error(StateError('Native sheet unavailable'));
}

class _FakeVetApi extends VetApi {
  _FakeVetApi({
    required this.searchHandler,
    required this.detailHandler,
    Future<VetReviewResult> Function(String vetId)? reviewHandler,
    this.reviewRequestHandler,
    this.createReviewHandler,
    this.uploadReviewHandler,
    this.helpfulHandler,
    this.reportHandler,
  }) : reviewHandler =
           reviewHandler ??
           ((_) async => const VetReviewResult(
             items: [],
             summary: VetReviewSummary(
               averageRating: null,
               reviewCount: 0,
               distribution: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
             ),
             total: 0,
             limit: 20,
           )),
       super(Dio());

  final Future<VetSearchResult> Function(VetSearchRequest request)
  searchHandler;
  final Future<VetDetail> Function(String vetId) detailHandler;
  final Future<VetReviewResult> Function(String vetId) reviewHandler;
  final _ReviewRequestHandler? reviewRequestHandler;
  final _CreateReviewHandler? createReviewHandler;
  final _UploadReviewPhotoHandler? uploadReviewHandler;
  final _HelpfulHandler? helpfulHandler;
  final _ReportHandler? reportHandler;

  @override
  Future<VetSearchResult> search(VetSearchRequest request) {
    return searchHandler(request);
  }

  @override
  Future<VetDetail> getDetail(String vetId) {
    return detailHandler(vetId);
  }

  @override
  Future<VetReviewResult> listReviews(
    String vetId, {
    VetReviewListRequest request = const VetReviewListRequest(),
  }) {
    final requestHandler = reviewRequestHandler;
    if (requestHandler != null) {
      return requestHandler(vetId, request);
    }

    return reviewHandler(vetId);
  }

  @override
  Future<VetReview> createReview(
    String vetId,
    CreateVetReviewInput input, {
    required String accessToken,
  }) {
    final handler = createReviewHandler;
    if (handler == null) {
      throw UnimplementedError('createReview');
    }

    return handler(vetId, input, accessToken);
  }

  @override
  Future<UploadReviewPhotoResult> uploadReviewPhoto(
    String vetId,
    UploadReviewPhotoInput input, {
    required String accessToken,
  }) {
    final handler = uploadReviewHandler;
    if (handler == null) {
      throw UnimplementedError('uploadReviewPhoto');
    }
    return handler(vetId, input, accessToken);
  }

  @override
  Future<VetReviewHelpfulResult> toggleHelpful(
    String reviewId, {
    required String accessToken,
  }) {
    final handler = helpfulHandler;
    if (handler == null) {
      throw UnimplementedError('toggleHelpful');
    }

    return handler(reviewId, accessToken);
  }

  @override
  Future<VetReviewReportResult> reportReview(
    String reviewId, {
    required String reason,
    String? description,
    required String accessToken,
  }) {
    final handler = reportHandler;
    if (handler == null) {
      throw UnimplementedError('reportReview');
    }

    return handler(reviewId, reason, description, accessToken);
  }
}

VetDetail _sampleVetDetail({
  String id = 'mochi-vet',
  String name = 'Mochi Vet',
  String city = 'Đà Nẵng',
  String district = 'Hải Châu',
  String address = '22 Bạch Đằng',
  List<String> services = const [],
  int reviewCount = 0,
  double? averageRating,
  bool? is24h,
  bool? isOpen,
  List<String> openHours = const [],
}) {
  return VetDetail(
    id: id,
    name: name,
    city: city,
    district: district,
    address: address,
    phone: '0912 333 444',
    summary: 'Khám tổng quát và theo dõi hồ sơ sức khỏe.',
    services: services,
    seedRank: 4,
    averageRating: averageRating,
    reviewCount: reviewCount,
    is24h: is24h ?? false,
    isOpen: isOpen,
    readyForMap: false,
    openHours: openHours,
    photoUrls: const [],
    source: const VetSource(
      url: 'https://example.com/mochi-vet',
      list: 'Danh sách kiểm duyệt PawMate',
      priorityTier: 'P1',
      enrichmentStatus: 'BASE_ONLY',
      selectionReason: 'Top local vet',
    ),
  );
}

VetReview _sampleReview({
  String id = 'review-1',
  int rating = 5,
  String title = 'Chăm sóc rất kỹ',
  String body = 'Bác sĩ giải thích rõ và theo dõi sau khi tiêm.',
  int helpfulCount = 0,
}) {
  return VetReview(
    id: id,
    vetId: 'mochi-vet',
    rating: rating,
    title: title,
    body: body,
    photoUrls: const [],
    isAnonymous: false,
    isVerifiedVisit: true,
    helpfulCount: helpfulCount,
    reportCount: 0,
    status: 'visible',
    sentiment: 'UNPROCESSED',
    isFlagged: false,
    reviewer: const VetReviewer(
      id: 'user-1',
      displayName: 'Thành viên PawMate',
    ),
    createdAt: '2026-04-29T05:00:00.000Z',
    updatedAt: '2026-04-29T05:00:00.000Z',
  );
}

VetReviewResult _reviewResult({
  List<VetReview> items = const [],
  String? nextCursor,
  int? total,
}) {
  final distribution = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0};
  for (final review in items) {
    distribution[review.rating] = (distribution[review.rating] ?? 0) + 1;
  }

  final averageRating = items.isEmpty
      ? null
      : items.fold<int>(0, (sum, review) => sum + review.rating) / items.length;

  return VetReviewResult(
    items: items,
    summary: VetReviewSummary(
      averageRating: averageRating,
      reviewCount: items.length,
      distribution: distribution,
    ),
    nextCursor: nextCursor,
    total: total ?? items.length,
    limit: 20,
  );
}
