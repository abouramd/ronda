package com.codingame.game;

import java.util.Optional;

/**
 * Declared in capture order: a 7 is followed by a 10, and nothing follows a 12.
 */
public enum Rank {
    ONE(1), TWO(2), THREE(3), FOUR(4), FIVE(5), SIX(6), SEVEN(7), SOTA(10), CABALLO(11), REY(12);

    private static final Rank[] ORDER = values();

    private final int number;

    Rank(int number) {
        this.number = number;
    }

    public int number() {
        return number;
    }

    public Optional<Rank> next() {
        return this == REY ? Optional.empty() : Optional.of(ORDER[ordinal() + 1]);
    }

    public static Optional<Rank> of(int number) {
        for (Rank rank : ORDER) {
            if (rank.number == number) {
                return Optional.of(rank);
            }
        }
        return Optional.empty();
    }
}
