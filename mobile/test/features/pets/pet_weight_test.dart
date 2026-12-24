import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/pets/domain/pet_weight.dart';

void main() {
  test('BUG-021 reads weights typed with a comma or a dot', () {
    expect(parsePetWeight('12,5'), 12.5);
    expect(parsePetWeight(' 12.5 '), 12.5);
    expect(parsePetWeight('12'), 12);
  });

  test('BUG-021 rejects text that is not one number', () {
    for (final text in ['', 'abc', '1,2,3', '1.234,5', '-']) {
      expect(parsePetWeight(text), isNull, reason: text);
    }
  });

  test('BUG-021 writes weights the Vietnamese way', () {
    expect(formatPetWeight(12.5), '12,5');
    expect(formatPetWeight(12), '12');
    expect(formatPetWeight(6.25), '6,25');
  });
}
