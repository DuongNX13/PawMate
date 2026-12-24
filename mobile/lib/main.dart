import 'dart:async';

import 'package:flutter/widgets.dart';

import 'app/app_scope.dart';
import 'app/pawmate_app.dart';
import 'core/network/app_dio.dart';
import 'core/network/system_proxy_override.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await configureSystemProxyOverride();
  unawaited(warmUpBackend(createAppDio()));
  runApp(const AppScope(child: PawMateApp()));
}
