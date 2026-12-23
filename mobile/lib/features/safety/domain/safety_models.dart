import 'package:flutter/foundation.dart';

enum SafetyTargetType {
  rescueCase('rescue_case'),
  rescueComment('rescue_comment'),
  adoptionListing('adoption_listing'),
  adoptionChat('adoption_chat');

  const SafetyTargetType(this.wireValue);

  final String wireValue;
}

enum ReportReason {
  spam('spam', 'Spam hoặc quảng cáo'),
  scam('scam', 'Lừa đảo, đòi tiền'),
  harassment('harassment', 'Quấy rối, xúc phạm'),
  sexualOrViolent('sexual_or_violent', 'Khiêu dâm hoặc bạo lực'),
  animalAbuse('animal_abuse', 'Ngược đãi động vật'),
  privateInformation('private_information', 'Lộ thông tin cá nhân'),
  other('other', 'Lý do khác');

  const ReportReason(this.wireValue, this.label);

  final String wireValue;
  final String label;
}

/// What the person reports, or whose author they block.
@immutable
class SafetyTarget {
  const SafetyTarget(this.type, this.id);

  final SafetyTargetType type;
  final String id;

  Map<String, dynamic> toJson() => {
    'targetType': type.wireValue,
    'targetId': id,
  };

  @override
  bool operator ==(Object other) =>
      other is SafetyTarget && other.type == type && other.id == id;

  @override
  int get hashCode => Object.hash(type, id);
}

@immutable
class BlockedPerson {
  const BlockedPerson({
    required this.userId,
    required this.displayName,
    required this.blockedAt,
  });

  factory BlockedPerson.fromJson(Map<String, dynamic> json) {
    final name = json['displayName']?.toString().trim() ?? '';
    return BlockedPerson(
      userId: json['userId'] as String,
      displayName: name.isEmpty ? 'Người dùng PawMate' : name,
      blockedAt: DateTime.parse(json['blockedAt'] as String),
    );
  }

  final String userId;
  final String displayName;
  final DateTime blockedAt;
}
