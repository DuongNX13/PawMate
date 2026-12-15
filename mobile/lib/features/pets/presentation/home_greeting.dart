/// Greeting for the home header, chosen from the device clock.
String homeGreeting(DateTime now) {
  final hour = now.hour;
  if (hour >= 5 && hour < 11) return 'Chào buổi sáng';
  if (hour >= 11 && hour < 13) return 'Chào buổi trưa';
  if (hour >= 13 && hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

/// Last word of the display name, which is the given name in Vietnamese.
String homeGreetingName(String? displayName) {
  final normalized = displayName?.trim();
  if (normalized == null || normalized.isEmpty) {
    return 'bạn';
  }
  return normalized.split(RegExp(r'\s+')).last;
}
