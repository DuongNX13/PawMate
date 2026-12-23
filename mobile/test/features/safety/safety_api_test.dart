import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pawmate_mobile/features/adoption/domain/adoption_request_chat_models.dart';
import 'package:pawmate_mobile/features/safety/data/safety_api.dart';
import 'package:pawmate_mobile/features/safety/domain/safety_models.dart';

const _target = SafetyTarget(SafetyTargetType.rescueComment, 'comment-1');

(SafetyApi, List<RequestOptions>) _api({
  Object? data,
  int statusCode = 204,
  String? errorCode,
}) {
  final requests = <RequestOptions>[];
  final dio = Dio(BaseOptions(baseUrl: 'https://api.example.test'))
    ..interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          requests.add(options);
          final response = Response<dynamic>(
            requestOptions: options,
            statusCode: statusCode,
            data: errorCode == null
                ? data
                : {
                    'error': {'code': errorCode, 'message': 'server text'},
                  },
          );
          if (errorCode == null) return handler.resolve(response);
          handler.reject(
            DioException(
              requestOptions: options,
              response: response,
              type: DioExceptionType.badResponse,
            ),
          );
        },
      ),
    );
  return (SafetyApi(dio, readToken: () async => 'token'), requests);
}

void main() {
  test('sends a report with its reason and trimmed note', () async {
    final (api, requests) = _api();

    await api.report(_target, reason: ReportReason.scam, note: '  Đòi cọc  ');

    expect(requests.single.method, 'POST');
    expect(requests.single.path, '/reports');
    expect(requests.single.headers['Authorization'], 'Bearer token');
    expect(requests.single.data, {
      'targetType': 'rescue_comment',
      'targetId': 'comment-1',
      'reason': 'scam',
      'note': 'Đòi cọc',
    });
  });

  test('leaves an empty note out', () async {
    final (api, requests) = _api();

    await api.report(_target, reason: ReportReason.other, note: '  ');

    expect(requests.single.data, isNot(contains('note')));
  });

  test('blocks, lists and unblocks', () async {
    final (api, requests) = _api(
      statusCode: 200,
      data: {
        'data': [
          {
            'userId': 'user-1',
            'displayName': 'Minh',
            'blockedAt': '2026-12-23T01:00:00.000Z',
          },
          {'userId': 'user-2', 'blockedAt': '2026-12-22T01:00:00.000Z'},
        ],
      },
    );

    await api.block(_target);
    final people = await api.listBlocks();
    await api.unblock('user-1');

    expect(requests.map((item) => '${item.method} ${item.path}'), [
      'POST /me/blocks',
      'GET /me/blocks',
      'DELETE /me/blocks/user-1',
    ]);
    expect(people.map((person) => person.displayName), [
      'Minh',
      'Người dùng PawMate',
    ]);
  });

  test('explains refusals in Vietnamese', () async {
    final cases = {
      ('SAFETY_003', 409): 'Đây là nội dung của bạn.',
      ('SAFETY_002', 404): 'Nội dung này không còn nữa.',
      ('RATE_LIMITED', 429): 'Bạn đã thử quá nhiều lần. Hãy thử lại sau.',
      ('OTHER', 500): 'Chưa thực hiện được. Hãy thử lại.',
    };
    for (final MapEntry(key: (code, status), value: message) in cases.entries) {
      final (api, _) = _api(statusCode: status, errorCode: code);
      await expectLater(
        api.block(_target),
        throwsA(
          isA<SafetyException>().having((e) => e.message, 'message', message),
        ),
      );
    }
  });

  test('a chat thread says when the viewer blocked the other person', () {
    AdoptionChatThread parse(Map<String, dynamic> extra) =>
        AdoptionChatThread.fromJson({
          'threadId': 'thread-1',
          'requestId': 'request-1',
          'participantRole': 'adopter',
          'lastReadAt': '2026-12-23T01:00:00.000Z',
          'unreadCount': 0,
          'closedAt': '2026-12-23T01:00:00.000Z',
          ...extra,
        });

    expect(parse({}).blockedByMe, isFalse);
    final blocked = parse({'blockedByMe': true});
    expect(blocked.blockedByMe, isTrue);
    expect(blocked.copyWith(unreadCount: 1).blockedByMe, isTrue);
  });
}
