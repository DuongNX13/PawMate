import 'package:pawmate_mobile/features/safety/data/safety_api.dart';
import 'package:pawmate_mobile/features/safety/domain/safety_models.dart';

class FakeSafetySource implements SafetySource {
  SafetyException? error;
  List<BlockedPerson> people = [];
  final reports = <(SafetyTarget, ReportReason, String)>[];
  final blocks = <SafetyTarget>[];
  final unblocked = <String>[];

  void _failIfNeeded() {
    if (error case final failure?) throw failure;
  }

  @override
  Future<void> report(
    SafetyTarget target, {
    required ReportReason reason,
    String note = '',
  }) async {
    _failIfNeeded();
    reports.add((target, reason, note));
  }

  @override
  Future<void> block(SafetyTarget target) async {
    _failIfNeeded();
    blocks.add(target);
  }

  @override
  Future<void> unblock(String userId) async {
    _failIfNeeded();
    unblocked.add(userId);
    people = people.where((person) => person.userId != userId).toList();
  }

  @override
  Future<List<BlockedPerson>> listBlocks() async {
    _failIfNeeded();
    return people;
  }
}
