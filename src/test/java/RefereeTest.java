import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.OutputStream;
import java.io.PrintStream;
import java.util.List;
import java.util.Properties;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.Test;

import com.codingame.game.RondaEngine;
import com.codingame.gameengine.runner.MultiplayerGameRunner;
import com.codingame.gameengine.runner.simulate.GameResult;

/** Full matches through the real SDK runner. The league bosses are not public, so random bots play here. */
class RefereeTest {

    private static final int WOOD = 1;
    private static final int FULL_RULES = 2;

    private static GameResult run(long seed, int targetScore, Class<?> first, Class<?> second) {
        return run(FULL_RULES, seed, targetScore, first, second);
    }

    private static GameResult run(int league, long seed, int targetScore, Class<?> first, Class<?> second) {
        MultiplayerGameRunner runner = new MultiplayerGameRunner();
        runner.setLeagueLevel(league);
        runner.setSeed(seed);
        Properties parameters = new Properties();
        parameters.setProperty("targetScore", String.valueOf(targetScore));
        runner.setGameParameters(parameters);
        runner.addAgent(first);
        runner.addAgent(second);
        // The runner echoes the whole referee protocol to stdout.
        PrintStream out = System.out;
        System.setOut(new PrintStream(OutputStream.nullOutputStream()));
        try {
            return runner.simulate();
        } finally {
            System.setOut(out);
        }
    }

    private static String summaryOf(GameResult result) {
        return String.join("\n", result.summaries);
    }

    @Test
    void targetedMatchSpansSeveralDecks() {
        GameResult result = run(3, 21, RandomBot.class, RandomBot.class);

        assertNull(result.failCause);
        assertTrue(summaryOf(result).contains("Deck 2 of 6 opens"));
        assertTrue(Math.max(result.scores.get(0), result.scores.get(1)) >= 21);
    }

    @Test
    void aMatchPlaysSixDecksWithoutATarget() {
        GameResult result = run(4, 0, RandomBot.class, RandomBot.class);

        assertNull(result.failCause);
        assertTrue(summaryOf(result).contains("Deck 6 of 6 opens"));
        assertFalse(summaryOf(result).contains("Deck 7"));
        assertTrue(result.views.size() <= RondaEngine.MAX_TURNS + 1, "frames: " + result.views.size());
    }

    @Test
    void timeoutLosesAtOnce() {
        GameResult result = run(1, 0, RandomBot.class, SilentBot.class);

        assertNull(result.failCause);
        assertEquals(-1, result.scores.get(1));
        assertTrue(result.scores.get(0) >= 0);
        assertTrue(summaryOf(result).contains("$1 timed out"));
    }

    @Test
    void invalidCardLosesAtOnce() {
        GameResult result = run(1, 0, CheatingBot.class, RandomBot.class);

        assertNull(result.failCause);
        assertEquals(-1, result.scores.get(0));
        assertTrue(summaryOf(result).contains("$0 played a card that does not exist: 8 DHAB"));
    }

    /** Dealing must not tell which cards went to whom. */
    @Test
    void replayNeverNamesAHiddenCard() {
        Pattern deal = Pattern.compile("\\{\"kind\":\"DEAL\"[^}]*}");
        int deals = 0;
        for (String view : run(5, 0, RandomBot.class, RandomBot.class).views) {
            Matcher matcher = deal.matcher(view);
            while (matcher.find()) {
                deals++;
                assertFalse(matcher.group().contains("card"), matcher.group());
            }
        }
        assertEquals(6 * RondaEngine.MAX_DECKS, deals);
    }

    @Test
    void woodScoresOnlyTheCards() {
        for (int seed = 0; seed < 10; seed++) {
            GameResult result = run(WOOD, seed, 0, RandomBot.class, RandomBot.class);
            String summary = summaryOf(result);

            assertNull(result.failCause);
            for (String bonus : List.of("RONDA", "TRINGA", "MISSA", "B'WAHED", "B'KHAMSA", "B'ACHRA")) {
                assertFalse(summary.contains(bonus), bonus + " in Wood on seed " + seed + "\n" + summary);
            }
            for (String view : result.views) {
                assertFalse(view.contains("\"MISSA\"") || view.contains("\"RONDA\""), view);
            }
        }
    }
}
