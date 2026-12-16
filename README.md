# Moroccan Ronda

Referee and viewer for **Ronda**, a Moroccan card game played with the 40-card Spanish deck, written for the
[CodinGame SDK](https://github.com/CodinGame/codingame-game-engine) as a community multiplayer game.

Two bots take turns playing a card: a card of the same rank as one on the table captures it, together with the next
ranks in order. A match is 6 decks, and the player with more points at the end wins. The full rules and the protocol
are in the statements: [`config/level1`](config/level1/statement_en.html) (captures and card count only) and
[`config/level2`](config/level2/statement_en.html) (adds Ronda, Tringa, Missa and the darba).

## Run it

Requires Java 17 and Maven.

```sh
mvn test                          # engine, protocol and full-match tests
```

To watch a match, run `RondaMain` from `src/test/java` with the test classpath, then open
http://localhost:8888/test.html. It takes optional arguments: seed, target score (`0` plays all 6 decks), league
(`1` or `2`).

## Layout

- `src/main/java/com/codingame/game/RondaEngine.java`: the rules, with no dependency on the SDK.
- `src/main/java/com/codingame/game/Referee.java`: turns, timeouts, input and output for the bots.
- `src/main/java/com/codingame/game/ReplayFeed.java`: what the viewer receives each frame.
- `src/main/resources/view/ronda/`: the PixiJS viewer. The table and the cards are painted in code.
- `src/test/java/`: unit tests, full matches through the SDK runner, and the test bots.

The league bosses are not included; the tests use a random bot instead.

## Fonts

The viewer embeds Cinzel and Cormorant Garamond from Google Fonts, under the SIL Open Font License 1.1. The licences
are in `src/main/resources/view/ronda/fonts/`.
