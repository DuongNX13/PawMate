import 'dart:io';

void main(List<String> arguments) {
  if (arguments.length != 1) {
    stderr.writeln('Expected one path argument.');
    exitCode = 2;
    return;
  }
  final path = arguments.single;
  stdout.writeln('linkExists=${Link(path).existsSync()}');
  stdout.writeln('directoryExists=${Directory(path).existsSync()}');
  stdout.writeln('type=${FileSystemEntity.typeSync(path, followLinks: false)}');
}
