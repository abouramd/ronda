package com.codingame.game;

import java.util.List;

/**
 * What happened in the engine, in order. The referee turns these into the game summary and the replay.
 */
public sealed interface GameEvent {

    /**
     * @param of
     *            how many decks the match lasts at most
     */
    record DeckStarted(int number, int of, List<Card> table) implements GameEvent {
    }

    record HandsDealt(int number, int deckRemaining) implements GameEvent {
    }

    /**
     * A pair or three of a kind in a freshly dealt hand. {@code points} is 0 when the opponent's combination beat it.
     */
    record CombinationAnnounced(int player, Bonus kind, List<Card> cards, int points) implements GameEvent {
    }

    /**
     * @param taken
     *            the cards won, the played one included; empty when the card stays on the table
     */
    record CardPlayed(int player, Card card, List<Card> taken, Darba darba, boolean missa) implements GameEvent {
        public ActionFlag flag() {
            return switch (darba) {
                case BWAHED -> ActionFlag.BWAHED;
                case BKHAMSA -> ActionFlag.BKHAMSA;
                case BAACHRA -> ActionFlag.BAACHRA;
                case NONE -> missa ? ActionFlag.MISSA : taken.isEmpty() ? ActionFlag.NONE : ActionFlag.CAPTURE;
            };
        }
    }

    record LeftoversTaken(int player, List<Card> cards) implements GameEvent {
    }

    record MajorityScored(int player, int capturedCount, int points) implements GameEvent {
    }
}
