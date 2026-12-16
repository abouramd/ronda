package com.codingame.game;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.codingame.game.GameEvent.CardPlayed;
import com.codingame.game.GameEvent.CombinationAnnounced;
import com.codingame.game.GameEvent.DeckStarted;
import com.codingame.game.GameEvent.HandsDealt;
import com.codingame.game.GameEvent.LeftoversTaken;
import com.codingame.game.GameEvent.MajorityScored;

/**
 * Turns engine events into the animation steps that {@code view/ronda/timeline.js} plays.
 * <p>
 * Everything sent here is public. A dealt hand is only sent as far as a Ronda or Tringa reveals it; the spectator mode
 * of the viewer works hands out from the cards played later in the replay.
 */
final class ReplayFeed {

    /** The banner that opens each deck of a longer match, over the empty table. */
    private static final int TITLE_MS = 2200;
    private static final int DECK_MS = 800;
    private static final int DEAL_MS = 700;
    private static final int PLAY_MS = 500;
    private static final int TAKE_MS = 950;
    private static final int BADGE_MS = 900;
    private static final int END_MS = 1200;

    private final int[] score = new int[RondaEngine.PLAYER_COUNT];
    private List<Step> steps = new ArrayList<>();

    /** Serialized by Gson, which leaves null fields out. */
    static final class Step {
        final String kind;
        final int ms;
        Integer player;
        String card;
        List<String> cards;
        Integer deck;
        Integer number;
        Integer of;
        Integer points;
        String text;
        int[] score;
        List<Map<Bonus, Integer>> breakdown;

        private Step(String kind, int ms) {
            this.kind = kind;
            this.ms = ms;
        }
    }

    void add(GameEvent event) {
        if (event instanceof DeckStarted started) {
            if (started.of() > 1) {
                Step title = push("TITLE", TITLE_MS);
                title.number = started.number();
                title.of = started.of();
            }
            Step step = push("DECK", DECK_MS);
            step.number = started.number();
            step.of = started.of();
            step.cards = codes(started.table());
            step.deck = Deck.SIZE - started.table().size();
        } else if (event instanceof HandsDealt dealt) {
            Step step = push("DEAL", DEAL_MS);
            step.number = dealt.number();
            step.deck = dealt.deckRemaining();
        } else if (event instanceof CombinationAnnounced announced) {
            addBadge(announced.player(), announced.kind().name(), announced.points()).cards = codes(announced.cards());
        } else if (event instanceof CardPlayed played) {
            addPlay(played);
        } else if (event instanceof LeftoversTaken leftovers) {
            addTake(leftovers.player(), leftovers.cards());
        } else if (event instanceof MajorityScored majority) {
            addBadge(majority.player(), majority.capturedCount() + " CARDS", majority.points());
        }
    }

    private void addPlay(CardPlayed played) {
        Step play = push("PLAY", PLAY_MS);
        play.player = played.player();
        play.card = code(played.card());
        if (!played.taken().isEmpty()) {
            addTake(played.player(), played.taken());
        }
        if (played.darba() != Darba.NONE) {
            addBadge(played.player(), played.darba().call(), played.darba().points());
        }
        if (played.missa()) {
            addBadge(played.player(), "MISSA", RondaEngine.MISSA_POINTS);
        }
    }

    private void addTake(int player, Collection<Card> cards) {
        Step take = push("TAKE", TAKE_MS);
        take.player = player;
        take.cards = codes(cards);
    }

    private Step addBadge(int player, String name, int points) {
        score[player] += points;
        Step badge = push("BADGE", BADGE_MS);
        badge.player = player;
        badge.points = points;
        badge.text = points > 0 ? name + "! +" + points : name + " BEATEN";
        badge.score = score.clone();
        return badge;
    }

    /** Attaches what the bot said to the card it just played. */
    void addMessage(String message) {
        steps.stream().filter(step -> step.kind.equals("PLAY")).forEach(step -> step.text = message);
    }

    /**
     * @param winner
     *            null on a draw
     * @param reason
     *            why the match stopped early, or null when it ran its course
     */
    /**
     * @param scored
     *            the bonuses in play this league, the only rows of the score sheet
     */
    void addEnd(Integer winner, String reason, List<Player> players, Set<Bonus> scored) {
        Step end = push("END", END_MS);
        end.player = winner;
        end.text = reason;
        end.score = score.clone();
        end.breakdown = players.stream().map(player -> breakdownOf(player, scored)).toList();
    }

    private static Map<Bonus, Integer> breakdownOf(Player player, Set<Bonus> scored) {
        Map<Bonus, Integer> breakdown = new LinkedHashMap<>();
        Arrays.stream(Bonus.values()).filter(scored::contains).forEach(bonus -> breakdown.put(bonus, player.getPointsFrom(bonus)));
        return breakdown;
    }

    int duration() {
        return steps.stream().mapToInt(step -> step.ms).sum();
    }

    List<Step> flush() {
        List<Step> flushed = steps;
        steps = new ArrayList<>();
        return flushed;
    }

    private Step push(String kind, int ms) {
        Step step = new Step(kind, ms);
        steps.add(step);
        return step;
    }

    private static List<String> codes(Collection<Card> cards) {
        return cards.stream().map(ReplayFeed::code).toList();
    }

    private static String code(Card card) {
        return card.rank().number() + "_" + card.suit();
    }
}
