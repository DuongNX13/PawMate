/// Reads a weight typed as `12,5` or `12.5`; null when it is not one number.
double? parsePetWeight(String text) =>
    double.tryParse(text.trim().replaceAll(',', '.'));

/// Writes a weight with the Vietnamese decimal comma and no trailing zero.
String formatPetWeight(double weight) {
  final text = weight == weight.roundToDouble()
      ? weight.toStringAsFixed(0)
      : weight.toString();
  return text.replaceAll('.', ',');
}
