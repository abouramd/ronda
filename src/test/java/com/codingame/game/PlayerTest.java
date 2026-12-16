package com.codingame.game;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class PlayerTest {

    private static final Card SEVEN_OF_COINS = new Card(Rank.SEVEN, Suit.DHAB);

    private final Player player = new Player();

    @BeforeEach
    void holdTheSevenOfCoins() {
        PlayerState state = new PlayerState();
        state.receive(List.of(SEVEN_OF_COINS));
        player.sitDown(state);
    }

    @ParameterizedTest
    @CsvSource({
        "'PLAY 7 DHAB', ''",
        "'PLAY 7 DHAB; Ronda!', 'Ronda!'",
        "'PLAY 7 DHAB;Ronda!', 'Ronda!'",
        "'  PLAY  7  DHAB ; a ; b ', 'a ; b'"
    })
    void acceptsAPlayWithAnOptionalMessage(String line, String message) throws InvalidMoveException {
        assertEquals(new Player.Move(SEVEN_OF_COINS, message), player.parseMove(line));
    }

    @ParameterizedTest
    @CsvSource({ "ANY, ''", "'ANY; Yallah', Yallah" })
    void anyPlaysTheLowestCard(String line, String message) throws InvalidMoveException {
        Card two = new Card(Rank.TWO, Suit.KHAL);
        PlayerState state = new PlayerState();
        state.receive(List.of(SEVEN_OF_COINS, two));
        player.sitDown(state);
        assertEquals(new Player.Move(two, message), player.parseMove(line));
    }

    @ParameterizedTest
    @ValueSource(strings = { "ANY 7", "ANYTHING", "any", "", "PLAY", "PLAY 7", "7 DHAB", "play 7 coins", "PLAY 7 DHAB Ronda!", "PLAY -7 DHAB", "PLAY 99999999999 DHAB" })
    void rejectsAMalformedAction(String line) {
        assertTrue(assertThrows(InvalidMoveException.class, () -> player.parseMove(line)).getMessage().contains("invalid action"));
    }

    @ParameterizedTest
    @ValueSource(strings = { "PLAY 8 DHAB", "PLAY 9 COPAS", "PLAY 0 DHAB", "PLAY 7 HEARTS" })
    void rejectsACardThatDoesNotExist(String line) {
        assertTrue(assertThrows(InvalidMoveException.class, () -> player.parseMove(line)).getMessage().contains("does not exist"));
    }

    @Test
    void rejectsACardNotInHand() {
        assertTrue(assertThrows(InvalidMoveException.class, () -> player.parseMove("PLAY 7 COPAS")).getMessage().contains("not in hand"));
    }
}
