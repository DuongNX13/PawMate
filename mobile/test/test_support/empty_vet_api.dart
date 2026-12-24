import 'package:dio/dio.dart';
import 'package:pawmate_mobile/features/vets/data/vet_api.dart';
import 'package:pawmate_mobile/features/vets/domain/vet_models.dart';

/// Clinic list with no match, for screens that only look clinics up.
class EmptyVetApi extends VetApi {
  EmptyVetApi() : super(Dio());

  @override
  Future<VetSearchResult> search(VetSearchRequest request) async =>
      VetSearchResult(items: const [], total: 0, limit: request.limit);
}
