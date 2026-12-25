import 'package:flutter/widgets.dart';

import '../../app/theme/app_tokens.dart';

/// Shows the top of the page's main list, where forms put their error.
void scrollPageToTop(BuildContext context) {
  final controller = PrimaryScrollController.maybeOf(context);
  WidgetsBinding.instance.addPostFrameCallback((_) {
    if (controller == null || !controller.hasClients) return;
    controller.animateTo(
      0,
      duration: AppMotion.deliberate,
      curve: AppMotion.standardCurve,
    );
  });
}
