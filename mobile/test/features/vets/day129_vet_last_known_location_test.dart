import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart';
import 'package:pawmate_mobile/features/vets/data/vet_location_service.dart';

// Day 129 RC smoke: a fresh getCurrentPosition on Android registers an NMEA
// listener, and removing it deadlocked the emulator location service (ANR on
// the vet map). A recent last-known fix avoids that native round trip.
final _now = DateTime.utc(2026, 11, 30, 6);

Position _position(DateTime timestamp, {double lat = 10.77}) => Position(
  latitude: lat,
  longitude: 106.70,
  timestamp: timestamp,
  accuracy: 5,
  altitude: 0,
  altitudeAccuracy: 0,
  heading: 0,
  headingAccuracy: 0,
  speed: 0,
  speedAccuracy: 0,
);

class _Platform extends GeolocatorPlatform {
  Position? lastKnown;
  int currentCalls = 0;

  @override
  Future<bool> isLocationServiceEnabled() async => true;
  @override
  Future<LocationPermission> checkPermission() async =>
      LocationPermission.whileInUse;
  @override
  Future<Position?> getLastKnownPosition({
    bool forceLocationManager = false,
  }) async => lastKnown;
  @override
  Future<Position> getCurrentPosition({
    LocationSettings? locationSettings,
  }) async {
    currentCalls++;
    return _position(_now, lat: 21.02);
  }
}

void main() {
  late GeolocatorPlatform original;
  late _Platform platform;
  late GeolocatorVetLocationService service;

  setUp(() {
    original = GeolocatorPlatform.instance;
    platform = _Platform();
    GeolocatorPlatform.instance = platform;
    service = GeolocatorVetLocationService(now: () => _now);
  });
  tearDown(() => GeolocatorPlatform.instance = original);

  test('uses a recent last-known fix without a new position request', () async {
    platform.lastKnown = _position(_now.subtract(const Duration(minutes: 5)));

    final location = await service.resolveCurrentLocation();

    expect(location.latitude, 10.77);
    expect(platform.currentCalls, 0);
  });

  test('requests a fresh fix when the last-known one is stale', () async {
    platform.lastKnown = _position(_now.subtract(const Duration(hours: 2)));

    final location = await service.resolveCurrentLocation();

    expect(location.latitude, 21.02);
    expect(platform.currentCalls, 1);
  });

  test('requests a fresh fix when there is no last-known one', () async {
    final location = await service.resolveCurrentLocation();

    expect(location.latitude, 21.02);
    expect(platform.currentCalls, 1);
  });
}
