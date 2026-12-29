import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../../../core/location/current_position.dart';
import '../domain/vet_map_models.dart';

final vetLocationServiceProvider = Provider<VetLocationService>((ref) {
  return GeolocatorVetLocationService();
});

enum VetLocationFailureType {
  permissionDenied,
  serviceDisabled,
  timeout,
  unknown,
}

class VetLocationException implements Exception {
  const VetLocationException(this.type, this.message);

  final VetLocationFailureType type;
  final String message;

  @override
  String toString() => message;
}

abstract class VetLocationService {
  Future<VetMapLocation> resolveCurrentLocation();
}

/// A last-known fix younger than this is good enough to centre the vet map.
const _lastKnownMaxAge = Duration(minutes: 30);

class GeolocatorVetLocationService implements VetLocationService {
  GeolocatorVetLocationService({DateTime Function()? now})
    : _now = now ?? DateTime.now;

  final DateTime Function() _now;

  // A fresh Android fix registers and then removes an NMEA listener on the
  // main thread; on the Day 129 RC that removal deadlocked the platform
  // location service (ANR). Reusing a recent fix skips that round trip.
  Future<VetMapLocation?> _recentLastKnown() async {
    try {
      final last = await Geolocator.getLastKnownPosition();
      if (last == null) return null;
      if (_now().difference(last.timestamp) > _lastKnownMaxAge) return null;
      return VetMapLocation(latitude: last.latitude, longitude: last.longitude);
    } catch (_) {
      return null;
    }
  }

  @override
  Future<VetMapLocation> resolveCurrentLocation() async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      throw const VetLocationException(
        VetLocationFailureType.serviceDisabled,
        'Thiết bị đang tắt dịch vụ vị trí.',
      );
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }

    if (permission == LocationPermission.denied ||
        permission == LocationPermission.deniedForever) {
      throw const VetLocationException(
        VetLocationFailureType.permissionDenied,
        'PawMate chưa được cấp quyền truy cập vị trí.',
      );
    }

    final recent = await _recentLastKnown();
    if (recent != null) return recent;

    try {
      final position = await requestCurrentPosition(
        const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 8),
        ),
      );

      return VetMapLocation(
        latitude: position.latitude,
        longitude: position.longitude,
      );
    } on TimeoutException {
      throw const VetLocationException(
        VetLocationFailureType.timeout,
        'Thiết bị phản hồi vị trí quá chậm, hãy thử lại.',
      );
    } catch (_) {
      throw const VetLocationException(
        VetLocationFailureType.unknown,
        'Không xác định được vị trí hiện tại.',
      );
    }
  }
}
