package com.codingame.game;

import java.util.Comparator;

/**
 * Sorts by rank, then suit. {@link #toString()} is the form used in the bot protocol, e.g. {@code 7 DHAB}.
 */
public record Card(Rank rank, Suit suit) implements Comparable<Card> {

    private static final Comparator<Card> ORDER = Comparator.comparing(Card::rank).thenComparing(Card::suit);

    @Override
    public int compareTo(Card other) {
        return ORDER.compare(this, other);
    }

    @Override
    public String toString() {
        return rank.number() + " " + suit;
    }
}
