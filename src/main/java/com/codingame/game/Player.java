package com.codingame.game;

import java.util.Arrays;
import java.util.Collection;
import java.util.Optional;
import java.util.SortedSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.codingame.gameengine.core.AbstractMultiplayerPlayer;

public class Player extends AbstractMultiplayerPlayer {

    private static final int EXPECTED_OUTPUT_LINES = 1;
    private static final int MAX_MESSAGE_LENGTH = 40;
    private static final int MAX_ECHO_LENGTH = 60;
    private static final Pattern PLAY_COMMAND = Pattern.compile("(?:ANY|PLAY\\s+(?<rank>\\d{1,2})\\s+(?<suit>[A-Z]+))\\s*(?:;(?<message>.*))?");

    private PlayerState state;

    public record Move(Card card, String message) {
    }

    void sitDown(PlayerState state) {
        this.state = state;
    }

    @Override
    public int getExpectedOutputLines() {
        return EXPECTED_OUTPUT_LINES;
    }

    public SortedSet<Card> getHand() {
        return state.hand();
    }

    public Collection<Card> getCaptured() {
        return state.captured();
    }

    public int getPoints() {
        return state.score();
    }

    public int getPointsFrom(Bonus bonus) {
        return state.pointsFrom(bonus);
    }

    /**
     * Reads this turn's output and checks that the card named is in hand.
     */
    public Move readMove() throws TimeoutException, InvalidMoveException {
        return parseMove(getOutputs().get(0));
    }

    Move parseMove(String line) throws InvalidMoveException {
        Matcher command = PLAY_COMMAND.matcher(line.trim());
        if (!command.matches()) {
            throw new InvalidMoveException("gave an invalid action. Expected: PLAY <rank> <suit>, or ANY. Got: " + truncate(line.trim(), MAX_ECHO_LENGTH));
        }
        String message = command.group("message");
        Card card = command.group("rank") == null ? getHand().first() : findCard(command);
        return new Move(card, message == null ? "" : truncate(message.trim(), MAX_MESSAGE_LENGTH));
    }

    private Card findCard(Matcher command) throws InvalidMoveException {
        String cardName = command.group("rank") + " " + command.group("suit");
        Optional<Rank> rank = Rank.of(Integer.parseInt(command.group("rank")));
        Optional<Suit> suit = Arrays.stream(Suit.values()).filter(s -> s.name().equals(command.group("suit"))).findFirst();
        if (rank.isEmpty() || suit.isEmpty()) {
            throw new InvalidMoveException("played a card that does not exist: " + truncate(cardName, MAX_ECHO_LENGTH));
        }
        Card card = new Card(rank.get(), suit.get());
        if (!getHand().contains(card)) {
            throw new InvalidMoveException("played " + card + ", which is not in hand " + getHand());
        }
        return card;
    }

    private static String truncate(String text, int maxLength) {
        return text.length() <= maxLength ? text : text.substring(0, maxLength) + "...";
    }
}
