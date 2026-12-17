import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../app/theme/app_text_styles.dart';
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
      route: '/vets/list',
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

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Container(
        height: AppControlSize.bottomNavHeight,
        decoration: const BoxDecoration(
          color: AppColors.surface,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          boxShadow: AppShadows.soft,
        ),
        child: Row(
          children: destinations.map((item) {
            final isActive = item.isActive(currentRoute);

            return Expanded(
              child: Semantics(
                button: true,
                selected: isActive,
                label: item.label,
                child: ExcludeSemantics(
                  child: Material(
                    color: Colors.transparent,
                    borderRadius: BorderRadius.circular(AppRadius.pill),
                    child: InkWell(
                      onTap: isActive
                          ? null
                          : () => _select(context, item.route),
                      borderRadius: BorderRadius.circular(AppRadius.navActive),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 180),
                        height: AppControlSize.bottomNavHeight,
                        padding: const EdgeInsets.fromLTRB(
                          AppSpacing.s4,
                          AppSpacing.s12,
                          AppSpacing.s4,
                          AppSpacing.s8,
                        ),
                        decoration: BoxDecoration(
                          color: isActive
                              ? AppColors.navActive
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(
                            AppRadius.navActive,
                          ),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            ImageIcon(
                              AssetImage(item.iconAsset),
                              size: AppControlSize.bottomNavIcon,
                              color: isActive
                                  ? Colors.white
                                  : AppColors.navInactiveIcon,
                            ),
                            const SizedBox(height: AppSpacing.s4),
                            Flexible(
                              child: FittedBox(
                                fit: BoxFit.scaleDown,
                                child: Text(
                                  item.label,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: isActive
                                      ? AppTextStyles.navActive()
                                      : AppTextStyles.nav(),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  void _select(BuildContext context, String route) {
    final callback = onDestinationSelected;
    if (callback != null) {
      callback(route);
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
