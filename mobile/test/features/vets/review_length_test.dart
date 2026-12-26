import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/vets/domain/review_text.dart';

void main() {
  test('a review takes 1 to 500 characters, as the SRS says', () {
    expect(validateReviewBody('  '), 'Vui lòng nhập nội dung đánh giá.');
    expect(validateReviewBody('Ổn'), isNull);
    expect(validateReviewBody('a' * 500), isNull);
    expect(
      validateReviewBody('a' * 501),
      'Đánh giá tối đa 500 ký tự, bạn đang có 501.',
    );
  });
}
