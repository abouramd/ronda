package com.codingame.game;

/**
 * The strikes of a chain of equal cards played one after the other. Each player who answers takes the whole trick and
 * calls a bigger number: one, five, ten.
 */
public enum Darba {
    NONE(0, ""), BWAHED(1, "B'WAHED"), BKHAMSA(5, "B'KHAMSA"), BAACHRA(10, "B'ACHRA");

    private final int points;
    private final String call;

    Darba(int points, String call) {
        this.points = points;
        this.call = call;
    }

    public int points() {
        return points;
    }

    /** What the player says, as spelled in the statement. */
    public String call() {
        return call;
    }

    /** Whether one more card of the same rank wins the trick back. Four cards of a rank end the chain. */
    public boolean canBeAnswered() {
        return this == BWAHED || this == BKHAMSA;
    }

    public Darba answer() {
        if (!canBeAnswered()) {
            throw new IllegalStateException("Nothing answers " + this);
        }
        return this == BWAHED ? BKHAMSA : BAACHRA;
    }
}
