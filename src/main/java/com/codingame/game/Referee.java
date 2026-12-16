package com.codingame.game;

import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.OptionalInt;
import java.util.stream.Collectors;

import org.apache.commons.logging.Log;
import org.apache.commons.logging.LogFactory;

import com.codingame.game.GameEvent.CardPlayed;
import com.codingame.game.GameEvent.CombinationAnnounced;
import com.codingame.game.GameEvent.DeckStarted;
import com.codingame.game.GameEvent.HandsDealt;
import com.codingame.game.GameEvent.LeftoversTaken;
import com.codingame.game.GameEvent.MajorityScored;
import com.codingame.gameengine.core.AbstractPlayer.TimeoutException;
import com.codingame.gameengine.core.AbstractReferee;
import com.codingame.gameengine.core.GameManager;
import com.codingame.gameengine.core.MultiplayerGameManager;
import com.google.inject.Inject;

public class Referee extends AbstractReferee {

    private static final Log log = LogFactory.getLog(Referee.class);

    private static final int FIRST_TURN_MS = 1000;
    private static final int TURN_MS = 50;
    private static final int DISQUALIFIED_SCORE = -1;
    private static final String TARGET_SCORE_PARAMETER = "targetScore";
    private static final String VIEW_MODULE = "ronda";
    private static final String NO_ACTION = "NONE";
    /** Wood is captures and card counting; the bonuses arrive in the next league. */
    private static final int FULL_RULES_LEAGUE = 2;

    @Inject
    private MultiplayerGameManager<Player> gameManager;

    private final ReplayFeed replay = new ReplayFeed();
    private RondaEngine engine;

    @Override
    public void init() {
        int targetScore = readTargetScore();
        RondaEngine.Rules rules = gameManager.getLeagueLevel() >= FULL_RULES_LEAGUE ? RondaEngine.Rules.FULL : RondaEngine.Rules.COUNTING;
        engine = new RondaEngine(() -> Deck.shuffled(gameManager.getRandom()), RondaEngine.MAX_DECKS, targetScore, rules);
        for (Player player : gameManager.getPlayers()) {
            player.sitDown(engine.player(player.getIndex()));
        }
        gameManager.setMaxTurns(RondaEngine.MAX_TURNS);
        gameManager.setFirstTurnMaxTime(FIRST_TURN_MS);
        gameManager.setTurnMaxTime(TURN_MS);
        gameManager.setViewData(VIEW_MODULE, List.of());
    }

    /**
     * Reads the target score and writes it back, so that it shows up in the IDE's options.
     */
    private int readTargetScore() {
        String value = gameManager.getGameParameters().getProperty(TARGET_SCORE_PARAMETER, String.valueOf(RondaEngine.NO_TARGET));
        int targetScore = RondaEngine.NO_TARGET;
        try {
            targetScore = Math.max(RondaEngine.NO_TARGET, Integer.parseInt(value.trim()));
        } catch (NumberFormatException e) {
            log.warn("Ignoring " + TARGET_SCORE_PARAMETER + "=" + value + ": not a number");
        }
        gameManager.getGameParameters().setProperty(TARGET_SCORE_PARAMETER, String.valueOf(targetScore));
        return targetScore;
    }

    @Override
    public void gameTurn(int turn) {
        engine.startTurn().forEach(this::report);
        if (engine.isOver()) {
            endMatch();
        } else {
            playTurn(gameManager.getPlayer(engine.currentPlayer()), turn);
        }
        gameManager.setFrameDuration(replay.duration());
        gameManager.setViewData(VIEW_MODULE, replay.flush());
    }

    private void playTurn(Player player, int turn) {
        sendInputs(player, turn);
        player.execute();
        try {
            Player.Move move = player.readMove();
            engine.play(move.card()).forEach(this::report);
            if (!move.message().isEmpty()) {
                replay.addMessage(move.message());
            }
            if (engine.isOver()) {
                endMatch();
            }
        } catch (TimeoutException e) {
            disqualify(player, "timed out");
        } catch (InvalidMoveException e) {
            disqualify(player, e.getMessage());
        }
    }

    private void sendInputs(Player player, int turn) {
        Player opponent = gameManager.getPlayer(RondaEngine.opponentOf(player.getIndex()));
        if (turn <= RondaEngine.PLAYER_COUNT) {
            player.sendInputLine(String.valueOf(player.getIndex()));
        }
        player.sendInputLine(player.getPoints() + " " + opponent.getPoints() + " " + engine.deckRemaining());
        sendCards(player, player.getHand());
        sendCards(player, engine.table());
        player.sendInputLine(engine.lastPlay().map(play -> "PLAY " + play.card() + " " + play.flag()).orElse(NO_ACTION));
    }

    private static void sendCards(Player player, Collection<Card> cards) {
        player.sendInputLine(String.valueOf(cards.size()));
        cards.forEach(card -> player.sendInputLine(card.toString()));
    }

    private void disqualify(Player player, String reason) {
        player.deactivate("Disqualified");
        player.setScore(DISQUALIFIED_SCORE);
        Player winner = gameManager.getPlayer(RondaEngine.opponentOf(player.getIndex()));
        winner.setScore(winner.getPoints());
        gameManager.addToGameSummary(GameManager.formatErrorMessage(player.getNicknameToken() + " " + reason));
        gameManager.addToGameSummary(GameManager.formatSuccessMessage(winner.getNicknameToken() + " wins by disqualification"));
        replay.addEnd(winner.getIndex(), reason, gameManager.getPlayers(), engine.rules().bonuses());
        gameManager.endGame();
    }

    private void endMatch() {
        for (Player player : gameManager.getPlayers()) {
            player.setScore(player.getPoints());
            gameManager.addToGameSummary(player.getNicknameToken() + ": " + breakdownOf(player));
        }
        OptionalInt leader = engine.leader();
        if (leader.isPresent()) {
            gameManager.addToGameSummary(GameManager.formatSuccessMessage(nameOf(leader.getAsInt()) + " wins the match"));
            replay.addEnd(leader.getAsInt(), null, gameManager.getPlayers(), engine.rules().bonuses());
        } else {
            gameManager.addToGameSummary("The match is a draw");
            replay.addEnd(null, null, gameManager.getPlayers(), engine.rules().bonuses());
        }
        gameManager.endGame();
    }

    private static String breakdownOf(Player player) {
        String detail = Arrays.stream(Bonus.values())
            .filter(bonus -> player.getPointsFrom(bonus) > 0)
            .map(bonus -> bonus + " " + player.getPointsFrom(bonus))
            .collect(Collectors.joining(", "));
        return points(player.getPoints()) + (detail.isEmpty() ? "" : " (" + detail + ")");
    }

    private void report(GameEvent event) {
        replay.add(event);
        if (event instanceof DeckStarted started) {
            gameManager.addToGameSummary("Deck " + started.number() + " of " + started.of() + " opens with " + join(started.table()));
        } else if (event instanceof HandsDealt dealt) {
            gameManager.addToGameSummary("Deal " + dealt.number() + ", " + dealt.deckRemaining() + " cards left in the deck");
        } else if (event instanceof CombinationAnnounced announced) {
            String outcome = announced.points() > 0 ? "scores " + points(announced.points()) : "is beaten by a better combination";
            announce(announced.player(), announced.kind() + " of " + announced.cards().get(0).rank().number() + "s " + outcome);
        } else if (event instanceof CardPlayed played) {
            reportPlay(played);
        } else if (event instanceof LeftoversTaken leftovers) {
            gameManager.addToGameSummary(nameOf(leftovers.player()) + " made the last capture and takes " + join(leftovers.cards()));
        } else if (event instanceof MajorityScored majority) {
            announce(majority.player(), majority.capturedCount() + " cards score " + points(majority.points()));
        }
    }

    private void reportPlay(CardPlayed played) {
        String name = nameOf(played.player());
        if (played.taken().isEmpty()) {
            gameManager.addToGameSummary(name + " lays " + played.card());
        } else {
            gameManager.addToGameSummary(name + " plays " + played.card() + " and wins " + join(played.taken()));
        }
        if (played.darba() != Darba.NONE) {
            announce(played.player(), played.darba().call() + " scores " + points(played.darba().points()));
        }
        if (played.missa()) {
            announce(played.player(), "MISSA scores " + points(RondaEngine.MISSA_POINTS));
        }
    }

    /** For anything worth a marker on the replay's progress bar. */
    private void announce(int player, String text) {
        gameManager.addToGameSummary(nameOf(player) + ": " + text);
        gameManager.addTooltip(gameManager.getPlayer(player), text);
    }

    private String nameOf(int player) {
        return gameManager.getPlayer(player).getNicknameToken();
    }

    private static String points(int count) {
        return count == 1 ? "1 point" : count + " points";
    }

    private static String join(Collection<Card> cards) {
        return cards.stream().map(Card::toString).collect(Collectors.joining(", "));
    }
}
