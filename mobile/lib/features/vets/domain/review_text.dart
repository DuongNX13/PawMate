/// Same limit as the server (SRS: 1 to 500 characters).
const maxReviewLength = 500;

String? validateReviewBody(String? value) {
  final length = (value ?? '').trim().length;
  if (length == 0) return 'Vui lòng nhập nội dung đánh giá.';
  if (length > maxReviewLength) {
    return 'Đánh giá tối đa $maxReviewLength ký tự, bạn đang có $length.';
  }
  return null;
}
