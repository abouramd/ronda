package com.codingame.game;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

public final class Deck {

    public static final int SIZE = Suit.values().length * Rank.values().length;
    public static final int OPENING_TABLE_SIZE = 4;

    private final List<Card> cards;
    private int dealt;

    private Deck(List<Card> cards) {
        this.cards = cards;
    }

    /**
     * Reshuffles until the four cards that open the table have different ranks and do not form a sequence.
     */
    public static Deck shuffled(Random random) {
        List<Card> cards = allCards();
        do {
            Collections.shuffle(cards, random);
        } while (!hasValidOpening(cards));
        return new Deck(cards);
    }

    /**
     * A deck in a chosen order: 4 table cards, then 3 for player 0 and 3 for player 1, deal after deal.
     */
    public static Deck stacked(List<Card> cards) {
        if (cards.size() != SIZE || cards.stream().distinct().count() != SIZE) {
            throw new IllegalArgumentException("A deck needs each of the " + SIZE + " cards exactly once");
        }
        if (!hasValidOpening(cards)) {
            throw new IllegalArgumentException("The opening table must hold distinct ranks, not all in sequence: " + cards.subList(0, OPENING_TABLE_SIZE));
        }
        return new Deck(new ArrayList<>(cards));
    }

    public static List<Card> allCards() {
        List<Card> cards = new ArrayList<>(SIZE);
        for (Suit suit : Suit.values()) {
            for (Rank rank : Rank.values()) {
                cards.add(new Card(rank, suit));
            }
        }
        return cards;
    }

    private static boolean hasValidOpening(List<Card> cards) {
        int[] order = cards.stream().limit(OPENING_TABLE_SIZE).mapToInt(card -> card.rank().ordinal()).distinct().sorted().toArray();
        boolean distinct = order.length == OPENING_TABLE_SIZE;
        return distinct && order[order.length - 1] - order[0] >= OPENING_TABLE_SIZE;
    }

    public List<Card> draw(int count) {
        List<Card> drawn = List.copyOf(cards.subList(dealt, dealt + count));
        dealt += count;
        return drawn;
    }

    public int remaining() {
        return cards.size() - dealt;
    }

    public boolean isEmpty() {
        return remaining() == 0;
    }
}
