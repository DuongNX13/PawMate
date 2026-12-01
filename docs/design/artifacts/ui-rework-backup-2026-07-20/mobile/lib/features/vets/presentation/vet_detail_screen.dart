import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../../../app/theme/app_tokens.dart';
import '../../../core/media/image_picker_service.dart';
import '../../../core/widgets/primary_gradient_button.dart';
import '../application/vet_providers.dart';
import '../data/vet_api.dart';
import '../domain/vet_models.dart';
import 'vet_actions.dart';

class VetDetailScreen extends ConsumerWidget {
  const VetDetailScreen({
    super.key,
    required this.vetId,
    this.returnPath = '/vets/list',
  });

  final String vetId;
  final String returnPath;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final vetAsync = ref.watch(vetDetailProvider(vetId));

    return Scaffold(
      bottomNavigationBar: vetAsync.maybeWhen(
        data: (vet) => _VetDetailCtaBar(vet: vet),
        orElse: () => null,
      ),
      body: SafeArea(
        child: vetAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, _) => _VetStateCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Không tải được chi tiết phòng khám',
                  style: theme.textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 8),
                Text(error.toString(), style: theme.textTheme.bodyMedium),
                const SizedBox(height: 16),
                OutlinedButton(
                  onPressed: () => ref.invalidate(vetDetailProvider(vetId)),
                  child: const Text('Thử lại'),
                ),
              ],
            ),
          ),
          data: (vet) {
            final reviewsAsync = ref.watch(vetReviewListProvider(vet.id));

            return ListView(
              padding: const EdgeInsets.only(bottom: 132),
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(24, 10, 24, 12),
                  child: _VetDetailHeader(
                    onBack: () => context.go(returnPath),
                    onShare: () => _showSharePlaceholder(context),
                  ),
                ),
                _HeroCard(vet: vet),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 28, 20, 0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        vet.name,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.displaySmall?.copyWith(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w700,
                          height: 1.04,
                        ),
                      ),
                      const SizedBox(height: 10),
                      _VetStatusLine(vet: vet),
                      const SizedBox(height: 24),
                      _QuickFactsCard(vet: vet),
                      const SizedBox(height: 20),
                      _AddressCard(vet: vet),
                      const SizedBox(height: 30),
                      Text(
                        'Dịch vụ cung cấp',
                        style: theme.textTheme.headlineSmall?.copyWith(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 14),
                      Wrap(
                        spacing: 12,
                        runSpacing: 12,
                        children: vet.displayServices
                            .take(5)
                            .map(
                              (service) => _ServiceChip(
                                label: service,
                                background: service == vet.displayServices.first
                                    ? AppColors.primarySoft
                                    : AppColors.secondarySoft,
                                textColor: service == vet.displayServices.first
                                    ? AppColors.primary700
                                    : AppColors.secondary500,
                              ),
                            )
                            .toList(),
                      ),
                      const SizedBox(height: 18),
                      OutlinedButton.icon(
                        key: const Key('vet-detail-write-review-button'),
                        onPressed: () => _openWriteReview(context, ref, vet),
                        icon: const Icon(Icons.rate_review_outlined),
                        label: const Text('Viết đánh giá'),
                      ),
                      const SizedBox(height: 34),
                      Text(
                        'Đánh giá gần đây',
                        style: theme.textTheme.headlineMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 16),
                      _ReviewPreviewCard(vet: vet, reviewsAsync: reviewsAsync),
                      const SizedBox(height: 18),
                      _SourceAttributionCard(vet: vet),
                    ],
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  static Future<void> _openWriteReview(
    BuildContext context,
    WidgetRef ref,
    VetDetail vet,
  ) async {
    final submitted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _WriteReviewSheet(vet: vet),
    );

    if (submitted != true || !context.mounted) {
      return;
    }

    ref.invalidate(vetReviewListProvider(vet.id));
    ref.invalidate(vetDetailProvider(vet.id));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Đánh giá đã được gửi thành công.')),
    );
  }

  static void _showSharePlaceholder(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Chia sẻ phòng khám sẽ nối ở bước sau.')),
    );
  }
}

class _WriteReviewSheet extends ConsumerStatefulWidget {
  const _WriteReviewSheet({required this.vet});

  final VetDetail vet;

  @override
  ConsumerState<_WriteReviewSheet> createState() => _WriteReviewSheetState();
}

class _WriteReviewSheetState extends ConsumerState<_WriteReviewSheet> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _bodyController = TextEditingController();
  final List<XFile> _selectedPhotos = [];
  int _rating = 0;
  bool _isSubmitting = false;
  String? _errorMessage;

  @override
  void dispose() {
    _titleController.dispose();
    _bodyController.dispose();
    super.dispose();
  }

  String? _validateBody(String? value) {
    final body = (value ?? '').trim();
    if (body.isNotEmpty && body.length < 10) {
      return 'Nội dung cần ít nhất 10 ký tự nếu được nhập.';
    }
    return null;
  }

  String _resolveContentType(XFile photo) {
    final mimeType = photo.mimeType?.trim().toLowerCase();
    if (mimeType == 'image/jpeg' ||
        mimeType == 'image/png' ||
        mimeType == 'image/webp') {
      return mimeType!;
    }

    final name = (photo.name.isNotEmpty ? photo.name : photo.path)
        .toLowerCase();
    if (name.endsWith('.jpg') || name.endsWith('.jpeg')) {
      return 'image/jpeg';
    }
    if (name.endsWith('.png')) {
      return 'image/png';
    }
    if (name.endsWith('.webp')) {
      return 'image/webp';
    }

    throw const VetApiException('Ảnh đánh giá chỉ hỗ trợ JPEG, PNG hoặc WEBP.');
  }

  Future<void> _pickPhoto() async {
    if (_selectedPhotos.length >= 3 || _isSubmitting) {
      return;
    }

    final picker = ref.read(imagePickerProvider);
    final photo = await picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 82,
      maxWidth: 1600,
    );
    if (photo == null || !mounted) {
      return;
    }

    setState(() {
      _selectedPhotos.add(photo);
      _errorMessage = null;
    });
  }

  Future<List<String>> _uploadSelectedPhotos(String accessToken) async {
    final urls = <String>[];
    for (final photo in _selectedPhotos) {
      final bytes = await photo.readAsBytes();
      final result = await ref
          .read(vetApiProvider)
          .uploadReviewPhoto(
            widget.vet.id,
            UploadReviewPhotoInput(
              fileName: photo.name.isNotEmpty ? photo.name : 'review-photo',
              contentType: _resolveContentType(photo),
              base64Data: base64Encode(bytes),
            ),
            accessToken: accessToken,
          );
      urls.add(result.url);
    }

    return urls;
  }

  Future<void> _submit() async {
    if (_rating == 0) {
      setState(() {
        _errorMessage = 'Vui lòng chọn số sao trước khi gửi.';
      });
      return;
    }

    if (!(_formKey.currentState?.validate() ?? false) || _isSubmitting) {
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });

    try {
      final accessToken = await ref.read(vetReviewAccessTokenProvider.future);
      if (accessToken == null || accessToken.trim().isEmpty) {
        throw const VetApiException('Bạn cần đăng nhập để gửi đánh giá.');
      }

      final photoUrls = await _uploadSelectedPhotos(accessToken);

      await ref
          .read(vetApiProvider)
          .createReview(
            widget.vet.id,
            CreateVetReviewInput(
              rating: _rating,
              title: _titleController.text,
              body: _bodyController.text,
              photoUrls: photoUrls,
            ),
            accessToken: accessToken,
          );

      if (mounted) {
        Navigator.of(context).pop(true);
      }
    } on VetApiException catch (error) {
      if (!mounted) {
        return;
      }
      setState(() {
        _errorMessage = error.message;
      });
    } catch (_) {
      if (!mounted) {
        return;
      }
      setState(() {
        _errorMessage = 'Không gửi được đánh giá. Vui lòng thử lại.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final media = MediaQuery.of(context);

    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: media.size.height * 0.92),
          child: Container(
            padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
            decoration: const BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
            ),
            child: SingleChildScrollView(
              child: Form(
                key: _formKey,
                autovalidateMode: AutovalidateMode.onUserInteraction,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 44,
                      height: 4,
                      decoration: BoxDecoration(
                        color: AppColors.border,
                        borderRadius: BorderRadius.circular(AppRadius.pill),
                      ),
                    ),
                    const SizedBox(height: 18),
                    Text(
                      'Viết đánh giá',
                      style: theme.textTheme.headlineMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      widget.vet.name,
                      style: theme.textTheme.titleMedium?.copyWith(
                        color: AppColors.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 18),
                    Row(
                      children: List.generate(5, (index) {
                        final value = index + 1;
                        return IconButton(
                          key: Key('write-review-star-$value'),
                          onPressed: _isSubmitting
                              ? null
                              : () => setState(() {
                                  _rating = value;
                                  _errorMessage = null;
                                }),
                          icon: Icon(
                            value <= _rating
                                ? Icons.star_rounded
                                : Icons.star_border_rounded,
                            color: const Color(0xFFFFB547),
                            size: 34,
                          ),
                        );
                      }),
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      key: const Key('write-review-title-field'),
                      controller: _titleController,
                      textInputAction: TextInputAction.next,
                      decoration: const InputDecoration(
                        labelText: 'Tiêu đề',
                        hintText: 'Ví dụ: Chăm sóc rất kỹ',
                      ),
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      key: const Key('write-review-body-field'),
                      controller: _bodyController,
                      minLines: 4,
                      maxLines: 6,
                      validator: _validateBody,
                      decoration: const InputDecoration(
                        labelText: 'Nội dung',
                        hintText:
                            'Chia sẻ trải nghiệm sau khi sử dụng dịch vụ.',
                      ),
                    ),
                    const SizedBox(height: 14),
                    _ReviewPhotoPicker(
                      photos: _selectedPhotos,
                      isSubmitting: _isSubmitting,
                      onPickPhoto: _pickPhoto,
                      onRemovePhoto: (index) {
                        if (_isSubmitting) {
                          return;
                        }
                        setState(() {
                          _selectedPhotos.removeAt(index);
                        });
                      },
                    ),
                    if (_errorMessage != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        _errorMessage!,
                        key: const Key('write-review-error'),
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: AppColors.error,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                    const SizedBox(height: 20),
                    PrimaryGradientButton(
                      key: const Key('write-review-submit'),
                      label: _isSubmitting ? 'Đang gửi...' : 'Gửi đánh giá',
                      onPressed: _isSubmitting ? null : _submit,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ReviewPhotoPicker extends StatelessWidget {
  const _ReviewPhotoPicker({
    required this.photos,
    required this.isSubmitting,
    required this.onPickPhoto,
    required this.onRemovePhoto,
  });

  final List<XFile> photos;
  final bool isSubmitting;
  final VoidCallback onPickPhoto;
  final ValueChanged<int> onRemovePhoto;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Hình ảnh đính kèm',
          style: theme.textTheme.titleMedium?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            ...photos.asMap().entries.map(
              (entry) => Stack(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: Image.file(
                      File(entry.value.path),
                      width: 72,
                      height: 72,
                      fit: BoxFit.cover,
                    ),
                  ),
                  Positioned(
                    right: -8,
                    top: -8,
                    child: Semantics(
                      button: true,
                      label: 'Xóa ảnh đánh giá',
                      child: Material(
                        color: Colors.transparent,
                        child: InkWell(
                          key: Key('write-review-remove-photo-${entry.key}'),
                          onTap: () => onRemovePhoto(entry.key),
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                          child: SizedBox(
                            width: 48,
                            height: 48,
                            child: Center(
                              child: Container(
                                width: 32,
                                height: 32,
                                decoration: const BoxDecoration(
                                  color: AppColors.error,
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(
                                  Icons.close_rounded,
                                  color: Colors.white,
                                  size: 18,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            if (photos.length < 3)
              InkWell(
                key: const Key('write-review-add-photo'),
                onTap: isSubmitting ? null : onPickPhoto,
                borderRadius: BorderRadius.circular(16),
                child: Container(
                  width: 72,
                  height: 72,
                  decoration: BoxDecoration(
                    color: AppColors.background,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: const Icon(
                    Icons.add_photo_alternate_outlined,
                    color: AppColors.primary500,
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 6),
        Text(
          'Tối đa 3 ảnh, mỗi ảnh dưới 5MB.',
          style: theme.textTheme.labelMedium?.copyWith(
            color: AppColors.textSecondary,
          ),
        ),
      ],
    );
  }
}

class _VetDetailHeader extends StatelessWidget {
  const _VetDetailHeader({required this.onBack, required this.onShare});

  final VoidCallback onBack;
  final VoidCallback onShare;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return SizedBox(
      height: 64,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Align(
            alignment: Alignment.centerLeft,
            child: IconButton(
              onPressed: onBack,
              icon: const Icon(Icons.arrow_back_rounded, size: 28),
              tooltip: 'Quay lại',
            ),
          ),
          Text(
            'PawMate',
            style: theme.textTheme.headlineMedium?.copyWith(
              color: AppColors.primary700,
              fontWeight: FontWeight.w700,
              height: 1,
            ),
          ),
          Align(
            alignment: Alignment.centerRight,
            child: IconButton(
              onPressed: onShare,
              icon: const Icon(Icons.share_outlined, size: 28),
              tooltip: 'Chia sẻ',
            ),
          ),
        ],
      ),
    );
  }
}

class _HeroCard extends StatelessWidget {
  const _HeroCard({required this.vet});

  final VetDetail vet;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return SizedBox(
      height: 238,
      width: double.infinity,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Positioned.fill(child: CustomPaint(painter: _ClinicHeroPainter())),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.black.withValues(alpha: 0.05),
                    Colors.black.withValues(alpha: 0.34),
                  ],
                ),
              ),
            ),
          ),
          Positioned(
            right: 22,
            bottom: -28,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(AppRadius.pill),
                boxShadow: AppShadows.soft,
              ),
              child: Text(
                vet.averageRating != null
                    ? '⭐ ${vet.averageRating!.toStringAsFixed(1)} (${vet.reviewCount}+)'
                    : 'Top #${vet.seedRank}',
                style: theme.textTheme.titleMedium?.copyWith(
                  color: AppColors.textPrimary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ClinicHeroPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final sky = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [Color(0xFF8FB0BC), Color(0xFFF0D7B4)],
      ).createShader(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, sky);

    final ground = Paint()
      ..color = const Color(0xFF3D3A32).withValues(alpha: 0.45);
    canvas.drawRect(
      Rect.fromLTWH(0, size.height * 0.74, size.width, size.height * 0.26),
      ground,
    );

    final wall = Paint()..color = const Color(0xFFE7E4D7);
    final glass = Paint()
      ..color = const Color(0xFFBFD2D3).withValues(alpha: 0.86);
    final roof = Paint()..color = const Color(0xFF719057);
    final shadow = Paint()..color = Colors.black.withValues(alpha: 0.12);

    final building = RRect.fromRectAndRadius(
      Rect.fromLTWH(
        size.width * 0.12,
        size.height * 0.28,
        size.width * 0.78,
        size.height * 0.46,
      ),
      const Radius.circular(4),
    );
    canvas.drawRRect(building.shift(const Offset(0, 8)), shadow);
    canvas.drawRRect(building, wall);

    final roofPath = Path()
      ..moveTo(size.width * 0.10, size.height * 0.27)
      ..lineTo(size.width * 0.84, size.height * 0.18)
      ..lineTo(size.width * 0.92, size.height * 0.30)
      ..lineTo(size.width * 0.16, size.height * 0.38)
      ..close();
    canvas.drawPath(roofPath, roof);

    for (var i = 0; i < 4; i++) {
      final left = size.width * (0.20 + i * 0.145);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(
            left,
            size.height * 0.42,
            size.width * 0.10,
            size.height * 0.22,
          ),
          const Radius.circular(2),
        ),
        glass,
      );
    }

    final door = RRect.fromRectAndRadius(
      Rect.fromLTWH(
        size.width * 0.62,
        size.height * 0.42,
        size.width * 0.10,
        size.height * 0.30,
      ),
      const Radius.circular(2),
    );
    canvas.drawRRect(door, glass);

    final textPainter = TextPainter(
      text: const TextSpan(
        text: 'PetHome',
        style: TextStyle(
          color: Color(0xFF2E8A82),
          fontSize: 28,
          fontWeight: FontWeight.w700,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    textPainter.paint(canvas, Offset(size.width * 0.30, size.height * 0.32));
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _VetStatusLine extends StatelessWidget {
  const _VetStatusLine({required this.vet});

  final VetDetail vet;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Row(
      children: [
        Container(
          width: 9,
          height: 9,
          decoration: const BoxDecoration(
            color: AppColors.secondary500,
            shape: BoxShape.circle,
          ),
        ),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            '${vet.statusLabel} • ${_openingSummary(vet)}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: theme.textTheme.titleLarge?.copyWith(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ],
    );
  }
}

class _QuickFactsCard extends StatelessWidget {
  const _QuickFactsCard({required this.vet});

  final VetDetail vet;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: _MetricTile(
            icon: Icons.location_on_outlined,
            value: vet.distanceLabel ?? '1.2 km',
            label: 'KHOẢNG CÁCH',
            emphasized: false,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: _MetricTile(
            icon: Icons.emergency_outlined,
            value: vet.is24h == true ? 'Cấp cứu\n24/7' : vet.statusLabel,
            label: vet.is24h == true ? 'SẴN SÀNG' : 'TRẠNG THÁI',
            emphasized: true,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: _MetricTile(
            icon: Icons.vaccines_outlined,
            value: vet.displayServices.isNotEmpty
                ? vet.displayServices.first
                : 'Tiêm phòng',
            label: 'CÓ SẴN',
            emphasized: false,
          ),
        ),
      ],
    );
  }
}

class _MetricTile extends StatelessWidget {
  const _MetricTile({
    required this.icon,
    required this.value,
    required this.label,
    required this.emphasized,
  });

  final IconData icon;
  final String value;
  final String label;
  final bool emphasized;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final color = emphasized ? AppColors.primary700 : AppColors.textPrimary;

    return Container(
      height: 126,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: emphasized ? const Color(0xFFFFF7F2) : AppColors.surfaceMuted,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(
          color: emphasized ? AppColors.border : Colors.transparent,
        ),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: color, size: 22),
          const SizedBox(height: 6),
          Text(
            value,
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: theme.textTheme.titleMedium?.copyWith(
              color: color,
              fontWeight: FontWeight.w700,
              height: 1.05,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: theme.textTheme.labelSmall?.copyWith(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _AddressCard extends StatelessWidget {
  const _AddressCard({required this.vet});

  final VetDetail vet;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(18, 18, 18, 20),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: AppColors.border.withValues(alpha: 0.55)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.location_on_outlined,
            color: AppColors.primary500,
            size: 28,
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Text(
              '${vet.address}\n${vet.district}, ${vet.city}',
              maxLines: 3,
              overflow: TextOverflow.ellipsis,
              style: theme.textTheme.titleLarge?.copyWith(
                color: AppColors.textSecondary,
                fontWeight: FontWeight.w700,
                height: 1.32,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _VetDetailCtaBar extends StatelessWidget {
  const _VetDetailCtaBar({required this.vet});

  final VetDetail vet;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
        decoration: BoxDecoration(
          color: AppColors.surface,
          border: Border(
            top: BorderSide(color: AppColors.border.withValues(alpha: 0.5)),
          ),
          boxShadow: const [
            BoxShadow(
              color: Color(0x1F000000),
              blurRadius: 18,
              offset: Offset(0, -6),
            ),
          ],
        ),
        child: Row(
          children: [
            Expanded(
              child: _ActionButton(
                label: 'Chỉ đường',
                icon: Icons.directions_outlined,
                background: AppColors.surface,
                textColor: AppColors.primary500,
                borderColor: AppColors.primary500,
                onTap: () => launchVetDirections(context, vet),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _ActionButton(
                label: 'Gọi ngay',
                icon: Icons.phone_outlined,
                background: AppColors.primary500,
                textColor: Colors.white,
                onTap: () => launchVetCall(context, vet.phone),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    required this.label,
    this.icon,
    required this.background,
    required this.textColor,
    this.borderColor,
    required this.onTap,
  });

  final String label;
  final IconData? icon;
  final Color background;
  final Color textColor;
  final Color? borderColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(24),
      onTap: onTap,
      child: Ink(
        height: 54,
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(18),
          border: borderColor == null
              ? null
              : Border.all(color: borderColor!, width: 2),
        ),
        child: Center(
          child: Row(
            mainAxisSize: MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (icon != null) ...[
                Icon(icon, color: textColor, size: 21),
                const SizedBox(width: 8),
              ],
              Flexible(
                child: Text(
                  label,
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: textColor,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

String _openingSummary(VetDetail vet) {
  if (vet.is24h == true) {
    return 'Mở 24/7';
  }

  final match = RegExp(
    r'(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})',
  ).firstMatch(vet.openingNote);
  if (match != null) {
    return 'Đóng lúc ${match.group(2)}';
  }

  if (vet.isOpen == true) {
    return 'Đang mở cửa';
  }
  if (vet.isOpen == false) {
    return 'Tạm đóng';
  }

  return 'Giờ đang cập nhật';
}

class _ServiceChip extends StatelessWidget {
  const _ServiceChip({
    required this.label,
    required this.background,
    required this.textColor,
  });

  final String label;
  final Color background;
  final Color textColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(AppRadius.pill),
      ),
      child: Text(
        label,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: Theme.of(context).textTheme.labelLarge?.copyWith(
          color: textColor,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _ReviewPreviewCard extends ConsumerWidget {
  const _ReviewPreviewCard({required this.vet, required this.reviewsAsync});

  final VetDetail vet;
  final AsyncValue<VetReviewResult> reviewsAsync;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = Theme.of(context);
    final ratingLabel = vet.averageRating != null
        ? '${vet.averageRating!.toStringAsFixed(1)} sao'
        : 'Đang chờ đánh giá thật';
    final body = vet.reviewCount > 0
        ? 'Hiện có ${vet.reviewCount} lượt đánh giá đã được kiểm duyệt. Bạn có thể xem chi tiết hoặc gửi đánh giá của mình.'
        : 'Chưa có đánh giá nào cho phòng khám này. Hãy là người đầu tiên chia sẻ trải nghiệm.';

    final liveBody = reviewsAsync.maybeWhen(
      loading: () => 'Đang tải đánh giá thật từ PawMate...',
      error: (error, _) => 'Chưa tải được đánh giá: $error',
      data: (reviews) {
        final latestReview = reviews.items.isNotEmpty
            ? reviews.items.first
            : null;
        if (latestReview == null) {
          return 'Chưa có đánh giá PawMate cho ${vet.name}. Form đánh giá đã sẵn sàng để nhận đánh giá đầu tiên.';
        }

        return '${latestReview.starLabel} ${latestReview.title ?? latestReview.reviewer.displayName}\n${latestReview.body ?? 'Người dùng chưa nhập nội dung chi tiết.'}\n${reviews.summary.reviewCount} đánh giá - ${latestReview.helpfulCount} hữu ích';
      },
      orElse: () => body,
    );

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(22),
        boxShadow: AppShadows.soft,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Đánh giá PawMate • $ratingLabel',
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            liveBody,
            style: theme.textTheme.titleLarge?.copyWith(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w500,
              height: 1.3,
            ),
          ),
          reviewsAsync.maybeWhen(
            data: (reviews) {
              final latestReview = reviews.items.isNotEmpty
                  ? reviews.items.first
                  : null;
              if (latestReview == null && reviews.summary.reviewCount == 0) {
                return const SizedBox.shrink();
              }

              return Padding(
                padding: const EdgeInsets.only(top: 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _RatingDistributionChart(summary: reviews.summary),
                    if (latestReview != null) ...[
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        children: [
                          TextButton.icon(
                            key: const Key('review-helpful-button'),
                            onPressed: () =>
                                _toggleHelpful(context, ref, latestReview.id),
                            icon: const Icon(Icons.thumb_up_alt_outlined),
                            label: Text(
                              'Hữu ích (${latestReview.helpfulCount})',
                            ),
                          ),
                          TextButton.icon(
                            key: const Key('review-report-button'),
                            onPressed: () =>
                                _openReportSheet(context, ref, latestReview.id),
                            icon: const Icon(Icons.flag_outlined),
                            label: const Text('Báo cáo'),
                          ),
                        ],
                      ),
                    ],
                    Align(
                      alignment: Alignment.centerLeft,
                      child: TextButton.icon(
                        key: const Key('review-list-open-button'),
                        onPressed: reviews.items.isEmpty
                            ? null
                            : () => _openReviewListSheet(context, reviews),
                        icon: const Icon(Icons.format_list_bulleted_rounded),
                        label: const Text('Xem danh sách đánh giá'),
                      ),
                    ),
                  ],
                ),
              );
            },
            orElse: () => const SizedBox.shrink(),
          ),
        ],
      ),
    );
  }

  Future<void> _openReviewListSheet(
    BuildContext context,
    VetReviewResult initialResult,
  ) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _ReviewListSheet(vet: vet, initialResult: initialResult),
    );
  }

  Future<String> _requireAccessToken(WidgetRef ref) async {
    final accessToken = await ref.read(vetReviewAccessTokenProvider.future);
    if (accessToken == null || accessToken.trim().isEmpty) {
      throw const VetApiException('Bạn cần đăng nhập để tiếp tục.');
    }

    return accessToken;
  }

  Future<void> _toggleHelpful(
    BuildContext context,
    WidgetRef ref,
    String reviewId,
  ) async {
    final messenger = ScaffoldMessenger.of(context);

    try {
      final accessToken = await _requireAccessToken(ref);
      await ref
          .read(vetApiProvider)
          .toggleHelpful(reviewId, accessToken: accessToken);
      ref.invalidate(vetReviewListProvider(vet.id));
    } on VetApiException catch (error) {
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    } catch (_) {
      messenger.showSnackBar(
        const SnackBar(content: Text('Không cập nhật được lượt hữu ích.')),
      );
    }
  }

  Future<void> _openReportSheet(
    BuildContext context,
    WidgetRef ref,
    String reviewId,
  ) async {
    final reported = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _ReportReviewSheet(reviewId: reviewId),
    );

    if (reported == true && context.mounted) {
      ref.invalidate(vetReviewListProvider(vet.id));
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Báo cáo đã được gửi.')));
    }
  }
}

class _RatingDistributionChart extends StatelessWidget {
  const _RatingDistributionChart({required this.summary});

  final VetReviewSummary summary;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    var maxCount = 0;
    for (final count in summary.distribution.values) {
      if (count > maxCount) {
        maxCount = count;
      }
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          summary.averageRating == null
              ? 'Chưa có điểm trung bình'
              : '${summary.averageRating!.toStringAsFixed(1)} / 5 từ ${summary.reviewCount} đánh giá',
          style: theme.textTheme.titleMedium?.copyWith(
            color: AppColors.textSecondary,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 10),
        ...[5, 4, 3, 2, 1].map((rating) {
          final count = summary.distribution[rating] ?? 0;
          final widthFactor = maxCount == 0 ? 0.0 : count / maxCount;

          return Padding(
            key: Key('rating-row-$rating'),
            padding: const EdgeInsets.only(bottom: 6),
            child: Row(
              children: [
                SizedBox(
                  width: 32,
                  child: Text(
                    '$rating★',
                    style: theme.textTheme.labelLarge?.copyWith(
                      color: AppColors.textSecondary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(AppRadius.pill),
                    child: Container(
                      height: 8,
                      color: AppColors.border.withValues(alpha: 0.55),
                      alignment: Alignment.centerLeft,
                      child: FractionallySizedBox(
                        widthFactor: widthFactor,
                        child: Container(color: AppColors.primary500),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                SizedBox(
                  width: 24,
                  child: Text(
                    '$count',
                    textAlign: TextAlign.right,
                    style: theme.textTheme.labelMedium?.copyWith(
                      color: AppColors.textSecondary,
                    ),
                  ),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }
}

class _ReviewListSheet extends ConsumerStatefulWidget {
  const _ReviewListSheet({required this.vet, required this.initialResult});

  final VetDetail vet;
  final VetReviewResult initialResult;

  @override
  ConsumerState<_ReviewListSheet> createState() => _ReviewListSheetState();
}

class _ReviewListSheetState extends ConsumerState<_ReviewListSheet> {
  late final List<VetReview> _items;
  late VetReviewSummary _summary;
  String? _nextCursor;
  bool _isLoadingMore = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _items = [...widget.initialResult.items];
    _summary = widget.initialResult.summary;
    _nextCursor = widget.initialResult.nextCursor;
  }

  Future<void> _loadMore() async {
    final cursor = _nextCursor;
    if (cursor == null || _isLoadingMore) {
      return;
    }

    setState(() {
      _isLoadingMore = true;
      _errorMessage = null;
    });

    try {
      final result = await ref
          .read(vetApiProvider)
          .listReviews(
            widget.vet.id,
            request: VetReviewListRequest(cursor: cursor),
          );
      if (!mounted) {
        return;
      }
      setState(() {
        _items.addAll(result.items);
        _summary = result.summary;
        _nextCursor = result.nextCursor;
      });
    } on VetApiException catch (error) {
      if (!mounted) {
        return;
      }
      setState(() {
        _errorMessage = error.message;
      });
    } catch (_) {
      if (!mounted) {
        return;
      }
      setState(() {
        _errorMessage = 'Không tải thêm được đánh giá. Vui lòng thử lại.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _isLoadingMore = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return FractionallySizedBox(
      heightFactor: 0.92,
      child: Container(
        padding: const EdgeInsets.fromLTRB(24, 18, 24, 24),
        decoration: const BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 44,
              height: 4,
              decoration: BoxDecoration(
                color: AppColors.border,
                borderRadius: BorderRadius.circular(AppRadius.pill),
              ),
            ),
            const SizedBox(height: 18),
            Text(
              'Đánh giá ${widget.vet.name}',
              style: theme.textTheme.headlineMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 14),
            _RatingDistributionChart(summary: _summary),
            const SizedBox(height: 12),
            Expanded(
              child: _items.isEmpty
                  ? Center(
                      child: Text(
                        'Chưa có đánh giá nào.',
                        style: theme.textTheme.bodyLarge?.copyWith(
                          color: AppColors.textSecondary,
                        ),
                      ),
                    )
                  : ListView.separated(
                      itemBuilder: (context, index) =>
                          _ReviewListTile(review: _items[index]),
                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                      itemCount: _items.length,
                    ),
            ),
            if (_errorMessage != null) ...[
              const SizedBox(height: 10),
              Text(
                _errorMessage!,
                key: const Key('review-list-load-error'),
                style: theme.textTheme.bodyMedium?.copyWith(
                  color: AppColors.error,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
            if (_nextCursor != null) ...[
              const SizedBox(height: 12),
              PrimaryGradientButton(
                key: const Key('review-load-more-button'),
                label: _isLoadingMore ? 'Đang tải...' : 'Tải thêm đánh giá',
                onPressed: _isLoadingMore ? null : _loadMore,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _ReviewListTile extends StatelessWidget {
  const _ReviewListTile({required this.review});

  final VetReview review;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final body = review.body?.trim();

    return Container(
      key: Key('review-list-item-${review.id}'),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.background,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.border.withValues(alpha: 0.7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            '${review.starLabel} ${review.title ?? review.reviewer.displayName}',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          if (body != null && body.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(
              body,
              style: theme.textTheme.bodyMedium?.copyWith(
                color: AppColors.textSecondary,
                height: 1.35,
              ),
            ),
          ],
          const SizedBox(height: 8),
          Text(
            '${review.reviewer.displayName} • ${review.helpfulCount} hữu ích',
            style: theme.textTheme.labelMedium?.copyWith(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _ReportReviewSheet extends ConsumerStatefulWidget {
  const _ReportReviewSheet({required this.reviewId});

  final String reviewId;

  @override
  ConsumerState<_ReportReviewSheet> createState() => _ReportReviewSheetState();
}

class _ReportReviewSheetState extends ConsumerState<_ReportReviewSheet> {
  final _descriptionController = TextEditingController();
  String _reason = 'spam';
  String? _errorMessage;
  bool _isSubmitting = false;

  @override
  void dispose() {
    _descriptionController.dispose();
    super.dispose();
  }

  Future<void> _submitReport() async {
    if (_isSubmitting) {
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorMessage = null;
    });

    try {
      final accessToken = await ref.read(vetReviewAccessTokenProvider.future);
      if (accessToken == null || accessToken.trim().isEmpty) {
        throw const VetApiException('Bạn cần đăng nhập để báo cáo đánh giá.');
      }

      await ref
          .read(vetApiProvider)
          .reportReview(
            widget.reviewId,
            reason: _reason,
            description: _descriptionController.text,
            accessToken: accessToken,
          );

      if (mounted) {
        Navigator.of(context).pop(true);
      }
    } on VetApiException catch (error) {
      if (!mounted) {
        return;
      }
      setState(() {
        _errorMessage = error.message;
      });
    } catch (_) {
      if (!mounted) {
        return;
      }
      setState(() {
        _errorMessage = 'Không gửi được báo cáo. Vui lòng thử lại.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _isSubmitting = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final media = MediaQuery.of(context);
    const reasons = {
      'spam': 'Spam / quảng cáo',
      'false_information': 'Sai sự thật',
      'abusive': 'Nội dung xấu',
      'off_topic': 'Không liên quan',
      'other': 'Lý do khác',
    };

    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: media.size.height * 0.86),
          child: Container(
            padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
            decoration: const BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
            ),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Báo cáo đánh giá',
                    style: theme.textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: reasons.entries
                        .map(
                          (entry) => ChoiceChip(
                            key: Key('report-reason-${entry.key}'),
                            label: Text(entry.value),
                            selected: _reason == entry.key,
                            onSelected: _isSubmitting
                                ? null
                                : (selected) {
                                    if (!selected) {
                                      return;
                                    }
                                    setState(() {
                                      _reason = entry.key;
                                    });
                                  },
                          ),
                        )
                        .toList(),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    key: const Key('report-description-field'),
                    controller: _descriptionController,
                    minLines: 2,
                    maxLines: 4,
                    decoration: const InputDecoration(
                      labelText: 'Mô tả thêm',
                      hintText: 'Bổ sung chi tiết nếu cần.',
                    ),
                  ),
                  if (_errorMessage != null) ...[
                    const SizedBox(height: 12),
                    Text(
                      _errorMessage!,
                      key: const Key('report-review-error'),
                      style: theme.textTheme.bodyMedium?.copyWith(
                        color: AppColors.error,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                  const SizedBox(height: 18),
                  PrimaryGradientButton(
                    key: const Key('report-review-submit'),
                    label: _isSubmitting ? 'Đang gửi...' : 'Gửi báo cáo',
                    onPressed: _isSubmitting ? null : _submitReport,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _SourceAttributionCard extends StatelessWidget {
  const _SourceAttributionCard({required this.vet});

  final VetDetail vet;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final website = vet.website?.trim();
    final sourceMeta = <String>[
      'Nguồn kiểm duyệt: ${vet.source.list}',
      if (website != null && website.isNotEmpty) website,
    ].join(' • ');

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: const Color(0xFFFFF8F2),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFFFE5D5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            sourceMeta,
            style: theme.textTheme.labelLarge?.copyWith(
              color: AppColors.primary700,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            vet.source.selectionReason,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: AppColors.textSecondary,
              height: 1.35,
            ),
          ),
        ],
      ),
    );
  }
}

class _VetStateCard extends StatelessWidget {
  const _VetStateCard({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.circular(AppRadius.xl),
            boxShadow: AppShadows.soft,
          ),
          child: child,
        ),
      ),
    );
  }
}
