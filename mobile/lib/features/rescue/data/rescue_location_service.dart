import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../domain/rescue_map_models.dart';

final rescueLocationServiceProvider = Provider<RescueLocationService>((ref) {
  return GeolocatorRescueLocationService();
});

enum RescueLocationFailureType {
  permissionDenied,
  serviceDisabled,
  timeout,
  unknown,
}

class RescueLocationException implements Exception {
  const RescueLocationException(this.type, this.message);

  final RescueLocationFailureType type;
  final String message;

  @override
  String toString() => message;
}

abstract interface class RescueLocationService {
  Future<RescueMapLocation> resolveCurrentLocation();
}

class GeolocatorRescueLocationService implements RescueLocationService {
  @override
  Future<RescueMapLocation> resolveCurrentLocation() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      throw const RescueLocationException(
        RescueLocationFailureType.serviceDisabled,
        'Thiết bị đang tắt định vị. Bạn vẫn có thể xem danh sách theo thời gian.',
      );
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied ||
        permission == LocationPermission.deniedForever) {
      throw const RescueLocationException(
        RescueLocationFailureType.permissionDenied,
        'Chưa có quyền vị trí. Danh sách công khai vẫn dùng được.',
      );
    }

    try {
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 8),
        ),
      );
      return RescueMapLocation(
        latitude: position.latitude,
        longitude: position.longitude,
      );
    } on TimeoutException {
      throw const RescueLocationException(
        RescueLocationFailureType.timeout,
        'Thiết bị phản hồi vị trí quá chậm. Danh sách vẫn dùng được.',
      );
    } catch (_) {
      throw const RescueLocationException(
        RescueLocationFailureType.unknown,
        'Không xác định được vị trí hiện tại. Danh sách vẫn dùng được.',
      );
    }
  }
}
