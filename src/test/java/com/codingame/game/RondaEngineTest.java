package com.codingame.game;

import static com.codingame.game.Suit.KHAL;
import static com.codingame.game.Suit.DHAB;
import static com.codingame.game.Suit.COPAS;
import static com.codingame.game.Suit.SBADA;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.OptionalInt;
import java.util.Random;

import org.junit.jupiter.api.Test;

import com.codingame.game.GameEvent.CardPlayed;
import com.codingame.game.GameEvent.CombinationAnnounced;
import com.codingame.game.GameEvent.DeckStarted;
import com.codingame.game.GameEvent.LeftoversTaken;

class RondaEngineTest {

    private static final int RANDOM_MATCHES = 500;
    private static final int ONE_DECK = 1;

    private static Card card(int rank, Suit suit) {
        return new Card(Rank.of(rank).orElseThrow(), suit);
    }

    private static List<Card> cards(Card... cards) {
        return List.of(cards);
    }

    /** A one-deck match, first deal already dealt; the rest of the deck is in no particular order. */
    private static RondaEngine engineWith(List<Card> table, List<Card> hand0, List<Card> hand1) {
        return engineWith(table, hand0, hand1, RondaEngine.NO_TARGET);
    }

    private static RondaEngine engineWith(List<Card> table, List<Card> hand0, List<Card> hand1, int targetScore) {
        return engineWith(table, hand0, hand1, targetScore, RondaEngine.Rules.FULL);
    }

    private static RondaEngine engineWith(List<Card> table, List<Card> hand0, List<Card> hand1, int targetScore, RondaEngine.Rules rules) {
        List<Card> order = new ArrayList<>(table);
        order.addAll(hand0);
        order.addAll(hand1);
        Deck.allCards().stream().filter(card -> !order.contains(card)).toList().forEach(order::add);
        RondaEngine engine = new RondaEngine(() -> Deck.stacked(order), ONE_DECK, targetScore, rules);
        engine.startTurn();
        return engine;
    }

    private static CardPlayed play(RondaEngine engine, Card card) {
        return (CardPlayed) engine.play(card).get(0);
    }

    private static List<Card> sorted(List<Card> cards) {
        return cards.stream().sorted().toList();
    }

    @Test
    void sevenIsFollowedByTen() {
        RondaEngine engine = engineWith(
            cards(card(6, DHAB), card(7, DHAB), card(10, DHAB), card(12, DHAB)),
            cards(card(6, COPAS), card(1, COPAS), card(2, COPAS)),
            cards(card(3, COPAS), card(4, COPAS), card(5, COPAS))
        );

        CardPlayed played = play(engine, card(6, COPAS));

        assertEquals(
            cards(card(6, DHAB), card(6, COPAS), card(7, DHAB), card(10, DHAB)),
            sorted(played.taken())
        );
        assertEquals(cards(card(12, DHAB)), List.copyOf(engine.table()));
        assertEquals(ActionFlag.CAPTURE, played.flag());
        assertEquals(4, engine.player(0).captured().size());
    }

    @Test
    void twelveDoesNotWrapToOne() {
        RondaEngine engine = engineWith(
            cards(card(12, DHAB), card(1, DHAB), card(2, DHAB), card(5, DHAB)),
            cards(card(12, COPAS), card(3, COPAS), card(4, COPAS)),
            cards(card(6, COPAS), card(7, COPAS), card(10, COPAS))
        );

        assertEquals(cards(card(12, DHAB), card(12, COPAS)), sorted(play(engine, card(12, COPAS)).taken()));
        assertEquals(3, engine.table().size());
    }

    @Test
    void consecutiveCardsAreSafeWithoutAMatch() {
        RondaEngine engine = engineWith(
            cards(card(6, DHAB), card(7, DHAB), card(10, DHAB), card(12, DHAB)),
            cards(card(5, COPAS), card(1, COPAS), card(2, COPAS)),
            cards(card(3, COPAS), card(4, COPAS), card(11, COPAS))
        );

        CardPlayed played = play(engine, card(5, COPAS));

        assertTrue(played.taken().isEmpty());
        assertEquals(ActionFlag.NONE, played.flag());
        assertEquals(5, engine.table().size());
    }

    @Test
    void clearingTheTableScoresAMissa() {
        RondaEngine engine = engineWith(
            cards(card(6, DHAB), card(7, DHAB), card(10, DHAB), card(12, DHAB)),
            cards(card(11, DHAB), card(6, COPAS), card(1, COPAS)),
            cards(card(12, COPAS), card(3, COPAS), card(4, COPAS))
        );
        play(engine, card(11, DHAB));
        play(engine, card(12, COPAS));

        CardPlayed played = play(engine, card(6, COPAS));

        assertTrue(played.missa());
        assertEquals(ActionFlag.MISSA, played.flag());
        assertScores(engine, 1, 0);
    }

    /** The same plays score a Ronda, a b'wahed and a Missa under the full rules. */
    @Test
    void countingRulesScoreNoBonus() {
        RondaEngine engine = engineWith(
            cards(card(6, DHAB), card(7, DHAB), card(10, DHAB), card(12, DHAB)),
            cards(card(11, DHAB), card(11, COPAS), card(1, COPAS)),
            cards(card(11, SBADA), card(6, COPAS), card(4, COPAS)),
            RondaEngine.NO_TARGET, RondaEngine.Rules.COUNTING
        );
        assertScores(engine, 0, 0);

        play(engine, card(11, DHAB));
        assertEquals(ActionFlag.CAPTURE, play(engine, card(11, SBADA)).flag());
        play(engine, card(11, COPAS));
        CardPlayed sweep = play(engine, card(6, COPAS));

        assertTrue(engine.table().isEmpty());
        assertEquals(ActionFlag.CAPTURE, sweep.flag());
        assertScores(engine, 0, 0);
    }

    /** Both players hold two 5s, so a whole chain can be played. */
    private static RondaEngine chainScenario() {
        return engineWith(
            cards(card(6, DHAB), card(1, DHAB), card(2, DHAB), card(12, DHAB)),
            cards(card(5, DHAB), card(5, COPAS), card(10, COPAS)),
            cards(card(5, SBADA), card(5, KHAL), card(11, COPAS))
        );
    }

    @Test
    void strikingTheCardJustLaidIsBwahed() {
        RondaEngine engine = chainScenario();
        int before = engine.player(1).score();
        play(engine, card(5, DHAB));

        CardPlayed strike = play(engine, card(5, SBADA));

        assertEquals(Darba.BWAHED, strike.darba());
        assertEquals(ActionFlag.BWAHED, strike.flag());
        assertEquals(cards(card(5, DHAB), card(5, SBADA), card(6, DHAB)), sorted(strike.taken()));
        assertEquals(before + 1, engine.player(1).score());
    }

    @Test
    void bkhamsaTakesTheWholeTrickBackForFive() {
        RondaEngine engine = chainScenario();
        int before = engine.player(0).score();
        play(engine, card(5, DHAB));
        play(engine, card(5, SBADA));

        CardPlayed answer = play(engine, card(5, COPAS));

        assertEquals(Darba.BKHAMSA, answer.darba());
        assertEquals(ActionFlag.BKHAMSA, answer.flag());
        assertEquals(before + 5, engine.player(0).score());
        assertEquals(
            cards(card(5, DHAB), card(5, COPAS), card(5, SBADA), card(6, DHAB)),
            List.copyOf(engine.player(0).captured())
        );
        assertTrue(engine.player(1).captured().isEmpty());
    }

    @Test
    void baachraEndsTheChainForTen() {
        RondaEngine engine = chainScenario();
        int before = engine.player(1).score();
        play(engine, card(5, DHAB));
        play(engine, card(5, SBADA));
        play(engine, card(5, COPAS));

        CardPlayed last = play(engine, card(5, KHAL));

        assertEquals(Darba.BAACHRA, last.darba());
        assertEquals(ActionFlag.BAACHRA, last.flag());
        assertEquals(before + 1 + 10, engine.player(1).score());
        assertEquals(5, engine.player(1).captured().size());
        assertTrue(engine.player(0).captured().isEmpty());
        assertFalse(last.darba().canBeAnswered());
    }

    @Test
    void theFirstCardOfADealDoesNotStrike() {
        List<Card> table = cards(card(1, DHAB), card(2, DHAB), card(3, DHAB), card(12, DHAB));
        List<Card> order = new ArrayList<>(table);
        order.addAll(cards(card(4, DHAB), card(6, DHAB), card(10, DHAB)));
        order.addAll(cards(card(5, DHAB), card(7, DHAB), card(11, DHAB)));
        order.addAll(cards(card(11, COPAS), card(1, COPAS), card(2, COPAS)));
        Deck.allCards().stream().filter(card -> !order.contains(card)).toList().forEach(order::add);
        RondaEngine engine = new RondaEngine(() -> Deck.stacked(order), ONE_DECK, RondaEngine.NO_TARGET, RondaEngine.Rules.FULL);
        for (Card card : order.subList(4, 7)) {
            engine.startTurn();
            engine.play(card);
            engine.startTurn();
            engine.play(order.get(order.indexOf(card) + RondaEngine.HAND_SIZE));
        }
        assertEquals(new Card(Rank.CABALLO, DHAB), engine.lastPlay().orElseThrow().card());
        engine.startTurn();

        CardPlayed played = play(engine, card(11, COPAS));

        assertEquals(cards(card(11, DHAB), card(11, COPAS), card(12, DHAB)), sorted(played.taken()));
        assertEquals(Darba.NONE, played.darba());
        assertEquals(ActionFlag.CAPTURE, played.flag());
    }

    @Test
    void matchingAnOlderCardIsNotADarba() {
        RondaEngine engine = engineWith(
            cards(card(6, DHAB), card(1, DHAB), card(3, DHAB), card(12, DHAB)),
            cards(card(5, DHAB), card(2, COPAS), card(10, COPAS)),
            cards(card(6, SBADA), card(5, KHAL), card(11, COPAS))
        );
        play(engine, card(5, DHAB));
        assertEquals(Darba.NONE, play(engine, card(6, SBADA)).darba());
        play(engine, card(2, COPAS));
        assertEquals(Darba.NONE, play(engine, card(5, KHAL)).darba());
    }

    @Test
    void answeringAPlainCaptureLaysTheCard() {
        RondaEngine engine = engineWith(
            cards(card(6, DHAB), card(1, DHAB), card(3, DHAB), card(12, DHAB)),
            cards(card(6, COPAS), card(2, COPAS), card(10, COPAS)),
            cards(card(6, SBADA), card(5, KHAL), card(11, COPAS))
        );
        play(engine, card(6, COPAS));

        CardPlayed answer = play(engine, card(6, SBADA));

        assertTrue(answer.taken().isEmpty());
        assertEquals(Darba.NONE, answer.darba());
    }

    @Test
    void everyStrikeOverAnEmptyTableIsAMissaToo() {
        RondaEngine engine = engineWith(
            cards(card(6, DHAB), card(7, DHAB), card(10, DHAB), card(12, DHAB)),
            cards(card(11, DHAB), card(5, DHAB), card(5, COPAS)),
            cards(card(12, COPAS), card(5, SBADA), card(2, KHAL))
        );
        assertScores(engine, 1, 0);
        play(engine, card(11, DHAB));
        play(engine, card(12, COPAS));
        play(engine, card(5, DHAB));

        CardPlayed bwahed = play(engine, card(5, SBADA));

        assertTrue(bwahed.missa());
        assertEquals(ActionFlag.BWAHED, bwahed.flag());
        assertScores(engine, 1, 2);

        CardPlayed bkhamsa = play(engine, card(5, COPAS));

        assertTrue(bkhamsa.missa());
        assertEquals(ActionFlag.BKHAMSA, bkhamsa.flag());
        assertScores(engine, 1 + 5 + 1, 2);
    }

    private static RondaEngine deal(List<Card> hand0, List<Card> hand1) {
        return engineWith(cards(card(3, SBADA), card(5, SBADA), card(6, SBADA), card(11, SBADA)), hand0, hand1);
    }

    private static void assertScores(RondaEngine engine, int score0, int score1) {
        assertEquals(List.of(score0, score1), List.of(engine.player(0).score(), engine.player(1).score()));
    }

    @Test
    void loneRondaScoresOne() {
        assertScores(deal(
            cards(card(4, DHAB), card(4, COPAS), card(7, DHAB)),
            cards(card(1, KHAL), card(2, KHAL), card(3, KHAL))
        ), 1, 0);
    }

    @Test
    void higherRondaTakesBothPoints() {
        assertScores(deal(
            cards(card(7, DHAB), card(7, COPAS), card(1, DHAB)),
            cards(card(10, DHAB), card(10, COPAS), card(2, DHAB))
        ), 0, 2);
    }

    @Test
    void equalRondasScoreOneEach() {
        assertScores(deal(
            cards(card(7, DHAB), card(7, COPAS), card(1, DHAB)),
            cards(card(7, SBADA), card(7, KHAL), card(2, DHAB))
        ), 1, 1);
    }

    @Test
    void tringaBeatsAHigherRondaAndTakesItsPoint() {
        assertScores(deal(
            cards(card(1, DHAB), card(1, COPAS), card(1, SBADA)),
            cards(card(12, DHAB), card(12, COPAS), card(2, DHAB))
        ), 6, 0);
    }

    @Test
    void higherTringaTakesBoth() {
        assertScores(deal(
            cards(card(1, DHAB), card(1, COPAS), card(1, SBADA)),
            cards(card(2, DHAB), card(2, COPAS), card(2, SBADA))
        ), 0, 10);
    }

    @Test
    void openingTableNeverHoldsTwoCardsOfOneRank() {
        for (int seed = 0; seed < 2000; seed++) {
            List<Card> table = Deck.shuffled(new Random(seed)).draw(Deck.OPENING_TABLE_SIZE);
            assertEquals(Deck.OPENING_TABLE_SIZE, table.stream().map(Card::rank).distinct().count());
        }
    }

    @Test
    void openingTableIsNeverASequence() {
        List<Card> order = new ArrayList<>(cards(card(10, DHAB), card(6, COPAS), card(11, DHAB), card(7, KHAL)));
        Deck.allCards().stream().filter(card -> !order.contains(card)).toList().forEach(order::add);
        assertThrows(IllegalArgumentException.class, () -> Deck.stacked(order));

        for (int seed = 0; seed < 2000; seed++) {
            int[] ranks = Deck.shuffled(new Random(seed)).draw(Deck.OPENING_TABLE_SIZE).stream()
                .mapToInt(card -> card.rank().ordinal()).sorted().toArray();
            assertTrue(ranks[3] - ranks[0] > 3);
        }
    }

    @Test
    void theDealAlternatesBetweenDecks() {
        Random random = new Random(1);
        List<GameEvent> history = playOut(new RondaEngine(() -> Deck.shuffled(random), RondaEngine.MAX_DECKS, RondaEngine.NO_TARGET, RondaEngine.Rules.FULL), random);
        int deck = 0;
        boolean opening = false;
        for (GameEvent event : history) {
            if (event instanceof DeckStarted) {
                deck++;
                opening = true;
            } else if (opening && event instanceof CardPlayed played) {
                assertEquals((deck - 1) % 2, played.player());
                opening = false;
            }
        }
        assertEquals(RondaEngine.MAX_DECKS, deck);
    }

    @Test
    void sameSeedGivesTheSameDeck() {
        assertEquals(Deck.shuffled(new Random(7)).draw(Deck.SIZE), Deck.shuffled(new Random(7)).draw(Deck.SIZE));
    }

    @Test
    void cardMustBeInHand() {
        RondaEngine engine = chainScenario();
        assertThrows(IllegalArgumentException.class, () -> engine.play(card(5, SBADA)));
    }

    /** Plays random cards to the end, checking what must hold after every turn. */
    private static List<GameEvent> playOut(RondaEngine engine, Random random) {
        List<GameEvent> history = new ArrayList<>();
        while (true) {
            history.addAll(engine.startTurn());
            if (engine.isOver()) {
                return history;
            }
            List<Card> hand = List.copyOf(engine.player(engine.currentPlayer()).hand());
            history.addAll(engine.play(hand.get(random.nextInt(hand.size()))));
            if (engine.isOver()) {
                return history;
            }
            int accountedFor = engine.table().size() + engine.deckRemaining();
            for (int i = 0; i < RondaEngine.PLAYER_COUNT; i++) {
                accountedFor += engine.player(i).hand().size() + engine.player(i).captured().size();
            }
            assertEquals(Deck.SIZE, accountedFor);
        }
    }

    @Test
    void aSingleDeckTakes36TurnsAndEveryCardEndsUpCaptured() {
        for (int seed = 0; seed < RANDOM_MATCHES; seed++) {
            Random random = new Random(seed);
            RondaEngine engine = new RondaEngine(() -> Deck.shuffled(random), ONE_DECK, RondaEngine.NO_TARGET, RondaEngine.Rules.FULL);

            List<GameEvent> history = playOut(engine, random);

            assertEquals(RondaEngine.TURNS_PER_DECK, history.stream().filter(CardPlayed.class::isInstance).count());
            int count0 = engine.player(0).captured().size();
            int count1 = engine.player(1).captured().size();
            assertEquals(Deck.SIZE, count0 + count1);
            assertEquals(Math.max(0, count0 - 20), engine.player(0).pointsFrom(Bonus.MAJORITY));
            assertEquals(Math.max(0, count1 - 20), engine.player(1).pointsFrom(Bonus.MAJORITY));
        }
    }

    @Test
    void aFullMatchPlaysEveryDeckWithinTheTurnBudget() {
        assertEquals(6, RondaEngine.MAX_DECKS);
        for (int seed = 0; seed < RANDOM_MATCHES; seed += 10) {
            Random random = new Random(seed);
            List<GameEvent> history = playOut(new RondaEngine(() -> Deck.shuffled(random), RondaEngine.MAX_DECKS, RondaEngine.NO_TARGET, RondaEngine.Rules.FULL), random);

            assertEquals(RondaEngine.MAX_DECKS, history.stream().filter(DeckStarted.class::isInstance).count());
            long turns = history.stream().filter(CardPlayed.class::isInstance).count();
            assertEquals(RondaEngine.MAX_DECKS * RondaEngine.TURNS_PER_DECK, turns);
            assertTrue(turns <= RondaEngine.MAX_TURNS);
        }
    }

    @Test
    void sweepingWithTheLastCardIsNotAMissa() {
        int sweeps = 0;
        for (int seed = 0; seed < RANDOM_MATCHES; seed++) {
            Random random = new Random(seed);
            List<GameEvent> history = playOut(new RondaEngine(() -> Deck.shuffled(random), ONE_DECK, RondaEngine.NO_TARGET, RondaEngine.Rules.FULL), random);
            CardPlayed last = (CardPlayed) history.stream().filter(CardPlayed.class::isInstance).reduce((a, b) -> b).orElseThrow();
            boolean tableLeft = history.stream().anyMatch(LeftoversTaken.class::isInstance);
            if (!last.taken().isEmpty() && !tableLeft) {
                sweeps++;
                assertFalse(last.missa());
            }
        }
        assertTrue(sweeps > 0, "no seed swept the table with the last card");
    }

    @Test
    void leftoversGoToTheLastCapturerWithoutAMissa() {
        int checked = 0;
        for (int seed = 0; seed < RANDOM_MATCHES; seed++) {
            Random random = new Random(seed);
            List<GameEvent> history = playOut(new RondaEngine(() -> Deck.shuffled(random), ONE_DECK, RondaEngine.NO_TARGET, RondaEngine.Rules.FULL), random);
            int lastCapturer = -1;
            for (GameEvent event : history) {
                if (event instanceof CardPlayed played && !played.taken().isEmpty()) {
                    lastCapturer = played.player();
                } else if (event instanceof LeftoversTaken leftovers) {
                    checked++;
                    assertEquals(lastCapturer, leftovers.player());
                }
            }
        }
        assertTrue(checked > 0);
    }

    @Test
    void targetedMatchStopsAsSoonAsItIsReached() {
        int target = 21;
        for (int seed = 0; seed < RANDOM_MATCHES; seed++) {
            Random random = new Random(seed);
            RondaEngine engine = new RondaEngine(() -> Deck.shuffled(random), RondaEngine.MAX_DECKS, target, RondaEngine.Rules.FULL);

            List<GameEvent> history = playOut(engine, random);

            long decks = history.stream().filter(DeckStarted.class::isInstance).count();
            boolean reached = Math.max(engine.player(0).score(), engine.player(1).score()) >= target;
            assertTrue(reached || decks == RondaEngine.MAX_DECKS);
            assertEquals(engine.player(0).score() == engine.player(1).score() ? OptionalInt.empty()
                : OptionalInt.of(engine.player(0).score() > engine.player(1).score() ? 0 : 1), engine.leader());
        }
    }

    @Test
    void aRondaCanEndATargetedMatchBeforeAnyonePlays() {
        RondaEngine engine = engineWith(
            cards(card(1, DHAB), card(2, DHAB), card(3, DHAB), card(5, DHAB)),
            cards(card(4, DHAB), card(4, COPAS), card(7, DHAB)),
            cards(card(1, KHAL), card(2, KHAL), card(3, KHAL)),
            1
        );
        assertTrue(engine.isOver());
        assertThrows(IllegalStateException.class, () -> engine.play(card(4, DHAB)));
    }

    @Test
    void combinationsAreAnnouncedOncePerDeal() {
        for (int seed = 0; seed < RANDOM_MATCHES; seed++) {
            Random random = new Random(seed);
            RondaEngine engine = new RondaEngine(() -> Deck.shuffled(random), ONE_DECK, RondaEngine.NO_TARGET, RondaEngine.Rules.FULL);
            assertTrue(engine.startTurn().stream().filter(CombinationAnnounced.class::isInstance).count() <= RondaEngine.PLAYER_COUNT);
            engine.play(engine.player(0).hand().first());
            assertTrue(engine.startTurn().isEmpty());
        }
    }
}
