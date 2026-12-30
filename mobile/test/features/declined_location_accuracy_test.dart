import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart';
import 'package:pawmate_mobile/features/adoption/data/adoption_location_service.dart';
import 'package:pawmate_mobile/features/rescue/data/rescue_location_service.dart';
import 'package:pawmate_mobile/features/vets/data/vet_location_service.dart';

// BUG-081: location is on and allowed, but the user declines Google's
// "Location Accuracy" dialog. The plugin then reports the service as disabled,
// although the phone's own GPS still works.
class _DeclinedAccuracy extends GeolocatorPlatform {
  bool phoneGpsWorks = true;
  Object googleError = const LocationServiceDisabledException();
  final requests = <LocationSettings?>[];

  @override
  Future<bool> isLocationServiceEnabled() async => true;
  @override
  Future<LocationPermission> checkPermission() async =>
      LocationPermission.whileInUse;
  @override
  Future<Position?> getLastKnownPosition({
    bool forceLocationManager = false,
  }) async => null;
  @override
  Future<Position> getCurrentPosition({
    LocationSettings? locationSettings,
  }) async {
    requests.add(locationSettings);
    final usesPhoneGps =
        locationSettings is AndroidSettings &&
        locationSettings.forceLocationManager;
    if (!usesPhoneGps) throw googleError;
    if (!phoneGpsWorks) {
      throw const LocationServiceDisabledException();
    }
    // Android starts the GPS only for a high accuracy request; anything lower
    // waits for a network position that declining has switched off.
    if (locationSettings.accuracy != LocationAccuracy.high) {
      throw TimeoutException('no network position');
    }
    return Position(
      latitude: 10.7769,
      longitude: 106.7009,
      timestamp: DateTime.utc(2026, 12, 29),
      accuracy: 5,
      altitude: 0,
      altitudeAccuracy: 0,
      heading: 0,
      headingAccuracy: 0,
      speed: 0,
      speedAccuracy: 0,
    );
  }
}

void main() {
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  late GeolocatorPlatform original;
  late _DeclinedAccuracy platform;

  setUp(() {
    original = GeolocatorPlatform.instance;
    platform = _DeclinedAccuracy();
    GeolocatorPlatform.instance = platform;
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
  });
  tearDown(() {
    GeolocatorPlatform.instance = original;
    debugDefaultTargetPlatformOverride = null;
    binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
  });

  final sources = <String, Future<double> Function()>{
    'vet map': () async =>
        (await GeolocatorVetLocationService().resolveCurrentLocation())
            .latitude,
    'adoption': () async =>
        (await GeolocatorAdoptionLocationSource().resolveCurrentLocation())
            .latitude,
    'rescue': () async =>
        (await GeolocatorRescueLocationService().resolveCurrentLocation())
            .latitude,
  };

  sources.forEach((name, latitude) {
    test('$name uses the phone GPS when Google accuracy is declined', () async {
      expect(await latitude(), 10.7769);
      expect(platform.requests, hasLength(2));
      expect(
        platform.requests.last!.timeLimit,
        platform.requests.first!.timeLimit,
      );
    });
  });

  test('still reports a failure when the phone GPS fails too', () async {
    platform.phoneGpsWorks = false;

    await expectLater(
      GeolocatorVetLocationService().resolveCurrentLocation(),
      throwsA(isA<VetLocationException>()),
    );
    expect(platform.requests, hasLength(2));
  });

  test(
    'uses the phone GPS while the dialog is still open at the limit',
    () async {
      platform.googleError = TimeoutException('waiting for the dialog');
      binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);

      final location = await GeolocatorVetLocationService()
          .resolveCurrentLocation();

      expect(location.latitude, 10.7769);
    },
  );

  test('does not wait twice for a slow fix without a dialog', () async {
    platform.googleError = TimeoutException('no satellites');
    binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);

    await expectLater(
      GeolocatorVetLocationService().resolveCurrentLocation(),
      throwsA(
        isA<VetLocationException>().having(
          (error) => error.type,
          'type',
          VetLocationFailureType.timeout,
        ),
      ),
    );
    expect(platform.requests, hasLength(1));
  });

  test('does not try the Android fallback on iOS', () async {
    debugDefaultTargetPlatformOverride = TargetPlatform.iOS;

    await expectLater(
      GeolocatorVetLocationService().resolveCurrentLocation(),
      throwsA(isA<VetLocationException>()),
    );
    expect(platform.requests, hasLength(1));
  });
}
