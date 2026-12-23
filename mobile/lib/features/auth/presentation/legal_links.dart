import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../app/theme/app_text_styles.dart';
import '../../../app/theme/app_tokens.dart';
import '../../../core/network/app_dio.dart';
import '../data/terms.dart';

enum LegalPage {
  terms('Điều khoản sử dụng', '/terms'),
  privacy('Chính sách bảo mật', '/privacy');

  const LegalPage(this.title, this.path);

  final String title;
  final String path;
}

/// The backend serves the pages, so the app always opens the current text.
Future<void> openLegalPage(
  BuildContext context,
  WidgetRef ref,
  LegalPage page,
) async {
  final messenger = ScaffoldMessenger.of(context);
  final base = Uri.parse(ref.read(dioProvider).options.baseUrl);
  var opened = false;
  try {
    opened = await launchUrl(
      base.resolve(page.path),
      mode: LaunchMode.externalApplication,
    );
  } on Object {
    // Reported below, the same as a refusal from the platform.
  }
  if (!opened) {
    messenger.showSnackBar(
      SnackBar(content: Text('Không mở được ${page.title}. Hãy thử lại.')),
    );
  }
}

/// The consent box with links to both documents.
class TermsConsentField extends ConsumerWidget {
  const TermsConsentField({
    required this.value,
    required this.onChanged,
    super.key,
  });

  final bool value;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final onChanged = this.onChanged;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        MergeSemantics(
          child: InkWell(
            key: const Key('terms-consent-checkbox'),
            borderRadius: BorderRadius.circular(AppRadius.sm),
            onTap: onChanged == null ? null : () => onChanged(!value),
            child: Row(
              children: [
                SizedBox.square(
                  dimension: AppControlSize.minTouchTarget,
                  child: Checkbox(
                    value: value,
                    onChanged: onChanged == null
                        ? null
                        : (checked) => onChanged(checked ?? false),
                  ),
                ),
                Expanded(
                  child: Text(
                    'Tôi từ $minimumUserAge tuổi và đồng ý với Điều khoản '
                    'sử dụng, Chính sách bảo mật',
                    style: AppTextStyles.body(color: AppColors.textPrimary),
                  ),
                ),
              ],
            ),
          ),
        ),
        Wrap(
          children: [
            for (final page in LegalPage.values)
              TextButton(
                key: Key('legal-link-${page.name}'),
                style: TextButton.styleFrom(
                  minimumSize: const Size(
                    AppControlSize.minTouchTarget,
                    AppControlSize.minTouchTarget,
                  ),
                ),
                onPressed: () => openLegalPage(context, ref, page),
                child: Text(page.title),
              ),
          ],
        ),
      ],
    );
  }
}
