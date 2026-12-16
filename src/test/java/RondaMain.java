import java.util.Properties;

import com.codingame.gameengine.runner.MultiplayerGameRunner;

/**
 * Plays one match and serves the replay on http://localhost:8888/test.html
 * <p>
 * Optional arguments: seed, target score (41 is the most common one), league (1 is Wood, 2 adds the bonuses).
 */
public class RondaMain {

    private static final int FULL_RULES = 2;

    public static void main(String[] args) {
        MultiplayerGameRunner runner = new MultiplayerGameRunner();
        runner.setLeagueLevel(args.length > 2 ? Integer.parseInt(args[2]) : FULL_RULES);
        runner.addAgent(RandomBot.class, "Random 1");
        runner.addAgent(RandomBot.class, "Random 2");
        if (args.length > 0) {
            runner.setSeed(Long.parseLong(args[0]));
        }
        if (args.length > 1) {
            Properties parameters = new Properties();
            parameters.setProperty("targetScore", args[1]);
            runner.setGameParameters(parameters);
        }
        runner.start();
    }
}
