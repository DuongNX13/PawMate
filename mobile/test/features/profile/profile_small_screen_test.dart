// BUG-068: the profile on small phones and with large text.
import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import '../../test_support/small_screen_fixtures.dart';
import '../../test_support/small_screen_harness.dart';

void main() {
  for (final screen in smallScreens) {
    for (final state in ProfileState.values) {
      testWidgets('every text can be read, ${state.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpProfile(tester, screen, state: state);

        await expectAllTextReadable(tester, shows: profileShows[state]!);
      });
    }
  }

  // Fits across the card but not beside the avatar, where it would be shrunk.
  const mediumEmail = 'hong.phuong@pawmate.test';
  for (final screen in smallScreens.where((screen) => screen.textScale == 1)) {
    // With a short name, only at 320 is the status too wide for that column.
    for (final name in [longOwnerName, if (screen.width == 320) 'An']) {
      testWidgets('the email keeps its size under $name, ${screen.label}', (
        tester,
      ) async {
        await pumpProfile(
          tester,
          screen,
          email: mediumEmail,
          displayName: name,
        );

        final email = find.text(mediumEmail);
        expect(
          tester.getRect(email).width,
          moreOrLessEquals(tester.getSize(email).width, epsilon: 0.5),
        );
        final status = tester.renderObject<RenderParagraph>(
          find.text('Email đã xác minh'),
        );
        expect(
          status.size.height,
          lessThan(status.getMinIntrinsicHeight(double.infinity) * 1.5),
        );
      });
    }

    testWidgets('a long account email gets the whole card, ${screen.label}', (
      tester,
    ) async {
      // A short name would otherwise leave the email in the column beside the
      // avatar, scaled to half its size.
      await pumpProfile(tester, screen, state: ProfileState.shortAccount);

      final email = find.textContaining('pawmate.test');
      final avatarBottom = tester
          .getBottomLeft(find.byKey(const Key('profile-edit-action')))
          .dy;
      expect(tester.getTopLeft(email).dy, greaterThan(avatarBottom));

      final status = tester.renderObject<RenderParagraph>(
        find.text('Email đã xác minh'),
      );
      expect(
        status.size.height,
        lessThan(status.getMinIntrinsicHeight(double.infinity) * 1.5),
      );
      if (screen.width >= 360) {
        // The design keeps the whole email on one line from 360 up.
        expect(tester.getSize(email).height, lessThan(24));
        return;
      }
      // Below that it wraps at full size rather than shrinking, and is still
      // read aloud as one address.
      expect(tester.widget<Text>(email).semanticsLabel, longEmail);
      expect(
        tester.getRect(email).width,
        moreOrLessEquals(tester.getSize(email).width, epsilon: 0.5),
      );
      final paragraph = tester.renderObject<RenderParagraph>(
        find.descendant(of: email, matching: find.byType(RichText)),
      );
      final secondLine = paragraph.getPositionForOffset(
        Offset(1, paragraph.size.height - 1),
      );
      expect(
        paragraph.text.toPlainText().substring(secondLine.offset),
        '@pawmate.test',
      );
    });

    testWidgets('both pet cards are as tall as each other, ${screen.label}', (
      tester,
    ) async {
      await pumpProfile(tester, screen);

      expect(
        tester.getSize(find.byKey(const Key('profile-pet-p-short'))).height,
        tester.getSize(find.byKey(const Key('profile-pet-p-long'))).height,
      );
    });

    testWidgets('short pet names keep the designed card, ${screen.label}', (
      tester,
    ) async {
      await pumpProfile(tester, screen, state: ProfileState.shortNames);

      expect(
        tester.getSize(find.byKey(const Key('profile-pet-p-long'))).height,
        184,
      );
    });
  }

  // What the old design scaled each email to at 360 with default text: an email
  // still shrunk there may not be shrunk more than that.
  const before = {
    mediumEmail: 0.7661,
    'nguyen.hong.phuong@pawmate.test': 0.6054,
    longEmail: 0.4897,
  };

  // Whether the status pill or the name sends the email to its own row depends
  // on their lengths, so every mix is measured.
  for (final screen in smallScreens) {
    for (final name in ['An', longOwnerName]) {
      for (final state in [ProfileState.loaded, ProfileState.unverified]) {
        for (final email in before.keys) {
          testWidgets('the email is not shrunk, $name, ${state.name}, $email, '
              '${screen.label}', (tester) async {
            await pumpProfile(
              tester,
              screen,
              state: state,
              email: email,
              displayName: name,
            );
            // It may carry a break point before the "@".
            final text = find.byWidgetPredicate(
              (widget) =>
                  widget is Text &&
                  widget.data?.replaceAll('\u200B', '') == email,
            );
            final scale =
                tester.getRect(text).width / tester.getSize(text).width;

            // At 360 with the default text size the approved layout scales
            // an email longer than the whole card to fit.
            if (screen.width == 360 && email == longEmail) {
              expect(scale, greaterThanOrEqualTo(before[email]! - 0.005));
            } else {
              expect(scale, moreOrLessEquals(1));
            }
          });
        }
      }
    }
  }

  // From 360 to 389 wide an email is shrunk beside the avatar down to 80%, and
  // gets a row of its own before it goes below that. The medium one crosses 80%
  // between 367 and 368.
  for (final (width, email, moves) in const [
    (367.0, mediumEmail, true),
    (368.0, mediumEmail, false),
    (389.0, mediumEmail, false),
    (375.0, 'nguyen.hong.phuong@pawmate.test', true),
    (389.0, 'nguyen.hong.phuong@pawmate.test', true),
  ]) {
    testWidgets('$email ${moves ? 'gets its own row' : 'stays beside'}, '
        '$width wide', (tester) async {
      await pumpProfile(
        tester,
        SmallScreen(width, 800),
        email: email,
        displayName: 'An',
      );
      final text = find.text(email);
      final scale = tester.getRect(text).width / tester.getSize(text).width;
      final top = tester.getTopLeft(text).dy;
      final avatarBottom = tester
          .getBottomLeft(find.byKey(const Key('profile-edit-action')))
          .dy;

      if (moves) {
        expect(top, greaterThan(avatarBottom));
        expect(scale, moreOrLessEquals(1));
      } else {
        expect(top, lessThan(avatarBottom));
        expect(scale, inInclusiveRange(0.8, 1));
      }
    });
  }

  // The 80% is for the default text size. Larger text keeps its size: with
  // this status, only the email could send it off the avatar's side.
  testWidgets('larger text does not shrink the email to fit beside', (
    tester,
  ) async {
    const email = 'an@pawmate.test';
    await pumpProfile(
      tester,
      const SmallScreen(360, 800, textScale: 1.3),
      state: ProfileState.unverified,
      email: email,
      displayName: 'An',
    );
    final text = find.text(email);

    expect(
      tester.getRect(text).width / tester.getSize(text).width,
      moreOrLessEquals(1),
    );
  });

  // Text a little larger than default still takes the side-by-side layout.
  for (final screen in const [
    SmallScreen(360, 800, textScale: 1.3),
    SmallScreen(390, 844, textScale: 1.3),
  ]) {
    testWidgets('a short name does not shrink the email, ${screen.label}', (
      tester,
    ) async {
      const email = 'hong.phuong@pawmate.test';
      await pumpProfile(tester, screen, email: email, displayName: 'An');
      final text = find.text(email);

      expect(
        tester.getRect(text).width / tester.getSize(text).width,
        moreOrLessEquals(1),
      );
    });
  }

  for (final screen in largeTextNarrowScreens) {
    for (final state in ProfileState.values) {
      testWidgets('large text stays readable, ${state.name}, ${screen.label}', (
        tester,
      ) async {
        await pumpProfile(tester, screen, state: state);

        await expectAllTextReadable(
          tester,
          shows: profileShows[state]!,
          known: {
            // Still open at 320 with 200% text, as before this change.
            if (screen.width == 320) 'PawMate',
          },
        );
      });
    }
  }

  for (final screen in otherScreens) {
    testWidgets('lays out without overflow, ${screen.label}', (tester) async {
      await pumpProfile(tester, screen);

      await expectNoOverflowAnywhere(tester);
    });
  }

  // With 200% text on narrower phones some of these words are wider than their
  // line, so they break. The header's "PawMate" is still cut at 320 there, as
  // before this change.
  const header = 'truncated: "PawMate"';
  for (final screen in [...smallScreens, ...largeTextNarrowScreens]) {
    final narrow = screen.textScale == 2 && screen.width < 390;

    testWidgets('a one-word pet name is not split, ${screen.label}', (
      tester,
    ) async {
      await pumpProfile(tester, screen, petName: oneWordPetName);

      // 270 wide: more than the line of 254 at 320, but not at 360.
      if (narrow && screen.width == 320) {
        await expectOnlyIssues(
          tester,
          ['brokenWord: "$oneWordPetName" ($oneWordPetName)', header],
          word: oneWordPetName,
          room: 254,
        );
        return;
      }
      await expectAllTextReadable(tester, shows: [oneWordPetName]);
    });

    testWidgets('a one-word owner name is not split, ${screen.label}', (
      tester,
    ) async {
      await pumpProfile(tester, screen, displayName: oneWordOwnerName);

      // 313 wide: more than the whole card of 288 at 320. At 360 the card is
      // 328 and the line in it 286.
      if (narrow) {
        await expectOnlyIssues(
          tester,
          [
            'brokenWord: "$oneWordOwnerName" ($oneWordOwnerName)',
            if (screen.width == 320) header,
          ],
          word: oneWordOwnerName,
          room: screen.width == 320 ? 246 : 286,
        );
        return;
      }
      await expectAllTextReadable(tester, shows: [oneWordOwnerName]);
    });
  }
}
