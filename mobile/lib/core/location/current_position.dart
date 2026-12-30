import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:geolocator/geolocator.dart';

/// Asks for one position; on Android, falls back to the phone's own GPS.
///
/// Callers check first that location is on. Google Play services can still
/// show a "Location Accuracy" dialog: declining it is reported as a disabled
/// service, and reading it can take longer than the time limit. Neither means
/// the phone cannot be located.
Future<Position> requestCurrentPosition(LocationSettings settings) async {
  try {
    return await Geolocator.getCurrentPosition(locationSettings: settings);
  } on LocationServiceDisabledException {
    if (!_isAndroid) rethrow;
  } on TimeoutException {
    if (!_isAndroid || !_isCoveredByDialog) rethrow;
  }
  return Geolocator.getCurrentPosition(
    locationSettings: AndroidSettings(
      // Lower accuracy waits for a network position and never starts the GPS.
      accuracy: LocationAccuracy.high,
      timeLimit: settings.timeLimit,
      forceLocationManager: true,
    ),
  );
}

bool get _isAndroid =>
    !kIsWeb && defaultTargetPlatform == TargetPlatform.android;

bool get _isCoveredByDialog =>
    WidgetsBinding.instance.lifecycleState == AppLifecycleState.inactive;
