import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';

/// Asks for one position; on Android, falls back to the phone's own GPS.
///
/// Callers check first that location is on. Google Play services still reports
/// it as disabled when the user declines its "Location Accuracy" dialog, so
/// that answer alone does not mean the phone cannot be located.
Future<Position> requestCurrentPosition(LocationSettings settings) async {
  try {
    return await Geolocator.getCurrentPosition(locationSettings: settings);
  } on LocationServiceDisabledException {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) rethrow;
    return Geolocator.getCurrentPosition(
      locationSettings: AndroidSettings(
        accuracy: settings.accuracy,
        timeLimit: settings.timeLimit,
        forceLocationManager: true,
      ),
    );
  }
}
