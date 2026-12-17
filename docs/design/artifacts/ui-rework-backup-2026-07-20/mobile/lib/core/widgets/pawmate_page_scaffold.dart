import 'package:flutter/material.dart';

import 'pawmate_bottom_nav.dart';
import 'pawmate_fixed_cta_bar.dart';
import 'pawmate_top_bar.dart';

class PawMatePageScaffold extends StatelessWidget {
  const PawMatePageScaffold({
    super.key,
    required this.body,
    this.topBar,
    this.bottomNavCurrentRoute,
    this.bottomNavigationBar,
    this.fixedCtaBar,
    this.safeBody = false,
    this.bodyPadding = EdgeInsets.zero,
    this.backgroundColor,
    this.resizeToAvoidBottomInset = true,
    this.extendBody = false,
    this.floatingActionButton,
  }) : assert(
         bottomNavCurrentRoute == null || bottomNavigationBar == null,
         'Use bottomNavCurrentRoute or bottomNavigationBar, not both.',
       );

  final Widget body;
  final PawMateTopBar? topBar;
  final String? bottomNavCurrentRoute;
  final Widget? bottomNavigationBar;
  final PawMateFixedCtaBar? fixedCtaBar;
  final bool safeBody;
  final EdgeInsetsGeometry bodyPadding;
  final Color? backgroundColor;
  final bool resizeToAvoidBottomInset;
  final bool extendBody;
  final Widget? floatingActionButton;

  @override
  Widget build(BuildContext context) {
    Widget content = Padding(padding: bodyPadding, child: body);
    if (safeBody) {
      content = SafeArea(child: content);
    }

    final nav =
        bottomNavigationBar ??
        (bottomNavCurrentRoute == null
            ? null
            : PawMateBottomNav(currentRoute: bottomNavCurrentRoute!));
    final footer = switch ((fixedCtaBar, nav)) {
      (final PawMateFixedCtaBar cta, final Widget bottomNav) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [cta, bottomNav],
      ),
      (final PawMateFixedCtaBar cta, null) => cta,
      (null, final Widget bottomNav) => bottomNav,
      (null, null) => null,
    };

    return Scaffold(
      backgroundColor:
          backgroundColor ?? Theme.of(context).scaffoldBackgroundColor,
      resizeToAvoidBottomInset: resizeToAvoidBottomInset,
      extendBody: extendBody,
      appBar: topBar,
      body: content,
      bottomNavigationBar: footer,
      floatingActionButton: floatingActionButton,
    );
  }
}
