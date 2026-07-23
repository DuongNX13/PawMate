import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/rescue_api.dart';
import '../domain/rescue_case_models.dart';

final rescueCaseDetailProvider = FutureProvider.autoDispose
    .family<RescueCaseDetail, String>((ref, caseId) {
      return ref.watch(rescueApiProvider).getCase(caseId);
    });
