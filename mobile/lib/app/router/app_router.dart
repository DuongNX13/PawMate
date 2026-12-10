import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/widgets/placeholder_screen.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/otp_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/health/presentation/health_timeline_screen.dart';
import '../../features/notifications/presentation/notification_center_screen.dart';
import '../../features/onboarding/presentation/onboarding_gate_screen.dart';
import '../../features/onboarding/presentation/onboarding_screen.dart';
import '../../features/pets/presentation/create_pet_screen.dart';
import '../../features/pets/presentation/pet_detail_screen.dart';
import '../../features/pets/presentation/pet_list_screen.dart';
import '../../features/reminders/presentation/reminder_calendar_screen.dart';
import '../../features/vets/presentation/vet_detail_screen.dart';
import '../../features/vets/presentation/vet_list_screen.dart';
import '../../features/vets/presentation/vet_map_screen.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  const requestedLocation = String.fromEnvironment(
    'PAWMATE_INITIAL_ROUTE',
    defaultValue: '/launch',
  );
  const initialLocation = kReleaseMode ? '/launch' : requestedLocation;

  return GoRouter(
    initialLocation: initialLocation,
    routes: [
      GoRoute(
        path: '/launch',
        builder: (context, state) => const OnboardingGateScreen(),
      ),
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/auth/login',
        builder: (context, state) => LoginScreen(
          initialEmail: state.uri.queryParameters['email'],
          showVerifiedMessage: state.uri.queryParameters['verified'] == '1',
        ),
      ),
      GoRoute(
        path: '/auth/register',
        builder: (context, state) => const RegisterScreen(),
      ),
      GoRoute(
        path: '/auth/otp',
        builder: (context, state) =>
            OtpScreen(email: state.uri.queryParameters['email']),
      ),
      GoRoute(
        path: '/pets',
        builder: (context, state) => const PetListScreen(),
      ),
      GoRoute(
        path: '/pets/create',
        builder: (context, state) => const CreatePetScreen(),
      ),
      GoRoute(
        path: '/pets/:id',
        builder: (context, state) =>
            PetDetailScreen(petId: state.pathParameters['id'] ?? ''),
      ),
      GoRoute(
        path: '/vets/map',
        builder: (context, state) => const VetMapScreen(),
      ),
      GoRoute(
        path: '/vets/list',
        builder: (context, state) => const VetListScreen(),
      ),
      GoRoute(
        path: '/vets/:id',
        builder: (context, state) =>
            VetDetailScreen(vetId: state.pathParameters['id'] ?? 'unknown-vet'),
      ),
      GoRoute(
        path: '/health',
        builder: (context, state) => const HealthTimelineScreen(),
      ),
      GoRoute(
        path: '/health/reminders',
        builder: (context, state) => const ReminderCalendarScreen(),
      ),
      GoRoute(
        path: '/notifications',
        builder: (context, state) => const NotificationCenterScreen(),
      ),
      GoRoute(
        path: '/community',
        builder: (context, state) => const PlaceholderScreen(
          title: 'Cộng đồng',
          subtitle: 'Sẽ mở lại sau khi core flow MVP ổn định.',
        ),
      ),
      GoRoute(
        path: '/profile',
        builder: (context, state) => const PlaceholderScreen(
          title: 'Hồ sơ',
          subtitle:
              'Trung tâm hồ sơ sẽ được dựng tiếp sau khi auth và pet flow ổn định.',
          bottomNavRoute: '/profile',
        ),
      ),
      GoRoute(
        path: '/rescue',
        builder: (context, state) => const PlaceholderScreen(
          title: 'Cứu hộ',
          subtitle: 'Sẽ mở lại sau khi core flow MVP ổn định.',
        ),
      ),
    ],
  );
});
