package com.codingame.game;

import java.util.Collection;
import java.util.Collections;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.SortedSet;
import java.util.TreeSet;

/**
 * One side of the table as the rules see it. Only {@link RondaEngine} changes it.
 */
public final class PlayerState {

    private final SortedSet<Card> hand = new TreeSet<>();
    private final SortedSet<Card> captured = new TreeSet<>();
    private final Map<Bonus, Integer> pointsByBonus = new EnumMap<>(Bonus.class);

    public SortedSet<Card> hand() {
        return Collections.unmodifiableSortedSet(hand);
    }

    public SortedSet<Card> captured() {
        return Collections.unmodifiableSortedSet(captured);
    }

    public int score() {
        return pointsByBonus.values().stream().mapToInt(Integer::intValue).sum();
    }

    public int pointsFrom(Bonus bonus) {
        return pointsByBonus.getOrDefault(bonus, 0);
    }

    void receive(List<Card> cards) {
        hand.addAll(cards);
    }

    void discard(Card card) {
        hand.remove(card);
    }

    void capture(Collection<Card> cards) {
        captured.addAll(cards);
    }

    void surrender(Collection<Card> cards) {
        captured.removeAll(cards);
    }

    void clearCaptured() {
        captured.clear();
    }

    void award(Bonus bonus, int points) {
        pointsByBonus.merge(bonus, points, Integer::sum);
    }
}
