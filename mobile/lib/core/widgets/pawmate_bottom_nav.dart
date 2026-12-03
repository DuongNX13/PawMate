import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../app/router/app_navigation.dart';
import '../../app/theme/app_tokens.dart';

class PawMateBottomNav extends StatelessWidget {
  const PawMateBottomNav({
    super.key,
    required this.currentRoute,
    this.onDestinationSelected,
  });

  final String currentRoute;
  final ValueChanged<String>? onDestinationSelected;

  static const destinations = <PawMateBottomNavDestination>[
    PawMateBottomNavDestination(
      label: 'Home',
      iconAsset: 'assets/icons/navigation/home.png',
      route: '/pets',
      activePrefix: '/pets',
    ),
    PawMateBottomNavDestination(
      label: 'Vet',
      iconAsset: 'assets/icons/navigation/vet.png',
      route: '/vets/map',
      activePrefix: '/vets',
    ),
    PawMateBottomNavDestination(
      label: 'Health',
      iconAsset: 'assets/icons/navigation/health.png',
      route: '/health',
      activePrefix: '/health',
    ),
    PawMateBottomNavDestination(
      label: 'Rescue',
      iconAsset: 'assets/icons/navigation/rescue.png',
      route: '/rescue',
      activePrefix: '/rescue',
    ),
    PawMateBottomNavDestination(
      label: 'Profile',
      iconAsset: 'assets/icons/navigation/profile.png',
      route: '/profile',
      activePrefix: '/profile',
    ),
  ];

  // Figma v0.34 locks an icon-only bar (LOCKED/NAV/v0.33/ICON_ONLY): text
  // scale cannot change its height. Names reach assistive tech through
  // semantics labels and long-press tooltips.
  @override
  Widget build(BuildContext context) {
    // Floating pill: the bar is only as tall as a touch target and the
    // selection is a circle around the icon, so content gets the space.
    return Padding(
      padding: EdgeInsets.fromLTRB(
        AppSpacing.s16,
        0,
        AppSpacing.s16,
        _bottomInset(context),
      ),
      child: Container(
        height: AppControlSize.bottomNavHeight,
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.circular(AppRadius.pill),
          boxShadow: AppShadows.soft,
        ),
        child: Row(
          children: destinations
              .map((item) => Expanded(child: _item(context, item)))
              .toList(),
        ),
      ),
    );
  }

  Widget _item(BuildContext context, PawMateBottomNavDestination item) {
    final isActive = item.isActive(currentRoute);
    return Semantics(
      button: true,
      selected: isActive,
      label: item.label,
      onTap: () => _select(context, item.route),
      child: ExcludeSemantics(
        child: Tooltip(
          message: item.label,
          excludeFromSemantics: true,
          child: Material(
            type: MaterialType.transparency,
            child: InkWell(
              onTap: () => _select(context, item.route),
              customBorder: const StadiumBorder(),
              child: Center(
                child: AnimatedContainer(
                  duration: AppMotion.standard,
                  curve: AppMotion.standardCurve,
                  width: AppControlSize.bottomNavActiveHeight,
                  height: AppControlSize.bottomNavActiveHeight,
                  decoration: BoxDecoration(
                    color: isActive ? AppColors.navActive : Colors.transparent,
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: ImageIcon(
                      AssetImage(item.iconAsset),
                      size: AppControlSize.bottomNavIcon,
                      color: isActive
                          ? AppColors.white
                          : AppColors.navInactiveIcon,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  // Gesture bars (iOS home indicator, Android gesture nav) report a tall
  // inset but only need a small strip, so the bar sits lower. Taller insets
  // are Android three-button bars and keep their full height.
  static const _gestureInsetMax = 34.0;
  static const _gestureClearance = 20.0;

  static double _bottomInset(BuildContext context) {
    final inset = MediaQuery.paddingOf(context).bottom;
    if (inset > _gestureInsetMax) return inset;
    return inset < _gestureClearance ? inset : _gestureClearance;
  }

  void _select(BuildContext context, String route) {
    final callback = onDestinationSelected;
    if (callback != null) {
      callback(route);
      return;
    }
    final navigationScope = PawMateNavigationScope.maybeOf(context);
    if (navigationScope != null) {
      navigationScope.selectShellLocation(
        route,
        scrollContext: context,
        currentLocation: currentRoute,
      );
      return;
    }
    context.go(route);
  }
}

class PawMateBottomNavDestination {
  const PawMateBottomNavDestination({
    required this.label,
    required this.iconAsset,
    required this.route,
    required this.activePrefix,
  });

  final String label;
  final String iconAsset;
  final String route;
  final String activePrefix;

  bool isActive(String currentRoute) {
    return currentRoute == route ||
        currentRoute == activePrefix ||
        currentRoute.startsWith('$activePrefix/');
  }
}
