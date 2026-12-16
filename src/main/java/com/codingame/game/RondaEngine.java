package com.codingame.game;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.Set;
import java.util.function.Supplier;
import java.util.stream.Collectors;

import com.codingame.game.GameEvent.CardPlayed;
import com.codingame.game.GameEvent.CombinationAnnounced;
import com.codingame.game.GameEvent.DeckStarted;
import com.codingame.game.GameEvent.HandsDealt;
import com.codingame.game.GameEvent.LeftoversTaken;
import com.codingame.game.GameEvent.MajorityScored;

/**
 * The rules of Moroccan Ronda, with no dependency on the CodinGame SDK.
 * <p>
 * Call {@link #startTurn()}, then {@link #play(Card)} for {@link #currentPlayer()}, until {@link #isOver()}.
 */
public final class RondaEngine {

    public static final int PLAYER_COUNT = 2;
    public static final int HAND_SIZE = 3;
    public static final int RONDA_POINTS = 1;
    public static final int TRINGA_POINTS = 5;
    public static final int MISSA_POINTS = 1;
    public static final int MAJORITY_THRESHOLD = Deck.SIZE / PLAYER_COUNT;
    public static final int TURNS_PER_DECK = Deck.SIZE - Deck.OPENING_TABLE_SIZE;

    /** The longest match. Only whole decks are played, since the cards are counted at the end of a deck. */
    public static final int MAX_DECKS = 6;
    /** 216 turns. */
    public static final int MAX_TURNS = MAX_DECKS * TURNS_PER_DECK;
    /** Target score meaning "play every deck". */
    public static final int NO_TARGET = 0;

    /** Which ways to score are in play. */
    public enum Rules {
        /** Captures and the cards above 20 only: no Ronda, Tringa, Missa or darba. */
        COUNTING(EnumSet.of(Bonus.MAJORITY)),
        FULL(EnumSet.allOf(Bonus.class));

        private final Set<Bonus> bonuses;

        Rules(Set<Bonus> bonuses) {
            this.bonuses = Collections.unmodifiableSet(bonuses);
        }

        public Set<Bonus> bonuses() {
            return bonuses;
        }

        boolean scores(Bonus bonus) {
            return bonuses.contains(bonus);
        }
    }

    private static final int RONDA_SIZE = 2;
    private static final int TRINGA_SIZE = 3;

    private final Supplier<Deck> decks;
    private final int deckCount;
    private final int targetScore;
    private final Rules rules;
    private final List<PlayerState> players = List.of(new PlayerState(), new PlayerState());
    /** A card that matches a rank on the table always captures it, so each rank is there at most once. */
    private final Map<Rank, Card> table = new EnumMap<>(Rank.class);

    private Deck deck;
    private int deckNumber;
    private int dealNumber;
    private int currentPlayer;
    private int lastCapturer;
    private CardPlayed lastPlay;
    private boolean over;

    private record Combination(Bonus kind, Rank rank, List<Card> cards) {
        int points() {
            return kind == Bonus.TRINGA ? TRINGA_POINTS : RONDA_POINTS;
        }

        boolean beats(Combination other) {
            return kind == other.kind ? rank.compareTo(other.rank) > 0 : kind == Bonus.TRINGA;
        }
    }

    /**
     * @param deckCount
     *            how many decks the match lasts, unless {@code targetScore} is reached first
     * @param targetScore
     *            the score that ends the match at once, or {@link #NO_TARGET}
     */
    public RondaEngine(Supplier<Deck> decks, int deckCount, int targetScore, Rules rules) {
        if (deckCount < 1) {
            throw new IllegalArgumentException("A match needs at least one deck: " + deckCount);
        }
        if (targetScore < NO_TARGET) {
            throw new IllegalArgumentException("Negative target score: " + targetScore);
        }
        this.decks = decks;
        this.deckCount = deckCount;
        this.targetScore = targetScore;
        this.rules = rules;
    }

    /**
     * Deals if the hands are empty. Announcing a Ronda or Tringa can end a targeted match before anyone plays.
     */
    public List<GameEvent> startTurn() {
        requireRunning();
        List<GameEvent> events = new ArrayList<>();
        if (!handsAreEmpty()) {
            return events;
        }
        if (deck == null || deck.isEmpty()) {
            events.add(startDeck());
        }
        for (PlayerState player : players) {
            player.receive(deck.draw(HAND_SIZE));
        }
        dealNumber++;
        events.add(new HandsDealt(dealNumber, deck.remaining()));
        if (rules.scores(Bonus.RONDA)) {
            events.addAll(announceCombinations());
        }
        over = targetReached();
        return events;
    }

    private DeckStarted startDeck() {
        deck = decks.get();
        deckNumber++;
        dealNumber = 0;
        // The deal passes to the other player after each deck, and the dealer plays second.
        currentPlayer = (deckNumber - 1) % PLAYER_COUNT;
        lastPlay = null;
        players.forEach(PlayerState::clearCaptured);
        List<Card> opening = deck.draw(Deck.OPENING_TABLE_SIZE);
        opening.forEach(card -> table.put(card.rank(), card));
        return new DeckStarted(deckNumber, deckCount, opening);
    }

    private List<GameEvent> announceCombinations() {
        List<Optional<Combination>> held = players.stream().map(player -> combinationIn(player.hand())).toList();
        int pot = held.stream().flatMap(Optional::stream).mapToInt(Combination::points).sum();

        List<GameEvent> events = new ArrayList<>();
        for (int i = 0; i < PLAYER_COUNT; i++) {
            if (held.get(i).isEmpty()) {
                continue;
            }
            Combination mine = held.get(i).get();
            Optional<Combination> theirs = held.get(opponentOf(i));
            int points;
            if (theirs.isEmpty() || mine.beats(theirs.get())) {
                points = pot;
            } else if (theirs.get().beats(mine)) {
                points = 0;
            } else {
                points = mine.points();
            }
            players.get(i).award(mine.kind(), points);
            events.add(new CombinationAnnounced(i, mine.kind(), mine.cards(), points));
        }
        return events;
    }

    private static Optional<Combination> combinationIn(Collection<Card> hand) {
        return hand.stream()
            .collect(Collectors.groupingBy(Card::rank))
            .entrySet().stream()
            .filter(group -> group.getValue().size() >= RONDA_SIZE)
            .map(group -> new Combination(group.getValue().size() == TRINGA_SIZE ? Bonus.TRINGA : Bonus.RONDA, group.getKey(), group.getValue()))
            .findFirst();
    }

    /**
     * Plays a card for the current player and passes the turn.
     *
     * @throws IllegalArgumentException
     *             if the current player does not hold that card
     */
    public List<GameEvent> play(Card card) {
        requireRunning();
        PlayerState player = players.get(currentPlayer);
        if (!player.hand().contains(card)) {
            throw new IllegalArgumentException(card + " is not in hand " + player.hand());
        }
        boolean opensDeal = players.stream().allMatch(state -> state.hand().size() == HAND_SIZE);
        player.discard(card);

        List<GameEvent> events = new ArrayList<>();
        lastPlay = resolve(card, opensDeal);
        events.add(lastPlay);
        if (deckIsFinished()) {
            events.addAll(settleDeck());
            over = deckNumber == deckCount;
        }
        over |= targetReached();
        currentPlayer = opponentOf(currentPlayer);
        return events;
    }

    /**
     * @param opensDeal
     *            the first card of a deal never strikes the last card of the deal before
     */
    private CardPlayed resolve(Card card, boolean opensDeal) {
        boolean strikes = rules.scores(Bonus.DARBA) && !opensDeal && lastPlay != null && lastPlay.card().rank() == card.rank();
        if (strikes && lastPlay.darba().canBeAnswered()) {
            return strikeBack(card);
        }
        if (!table.containsKey(card.rank())) {
            table.put(card.rank(), card);
            return new CardPlayed(currentPlayer, card, List.of(), Darba.NONE, false);
        }

        List<Card> taken = new ArrayList<>(List.of(card));
        Optional<Rank> rank = Optional.of(card.rank());
        while (rank.isPresent() && table.containsKey(rank.get())) {
            taken.add(table.remove(rank.get()));
            rank = rank.get().next();
        }
        // The rank is still on the table, so if the last play had it too, that card was just laid there.
        return collect(card, taken, strikes ? Darba.BWAHED : Darba.NONE);
    }

    /**
     * The opponent has just won this rank with a darba, and loses that whole trick.
     */
    private CardPlayed strikeBack(Card card) {
        players.get(opponentOf(currentPlayer)).surrender(lastPlay.taken());
        List<Card> taken = new ArrayList<>(List.of(card));
        taken.addAll(lastPlay.taken());
        return collect(card, taken, lastPlay.darba().answer());
    }

    private CardPlayed collect(Card card, List<Card> taken, Darba darba) {
        PlayerState player = players.get(currentPlayer);
        player.capture(taken);
        player.award(Bonus.DARBA, darba.points());
        boolean missa = rules.scores(Bonus.MISSA) && table.isEmpty() && !deckIsFinished();
        if (missa) {
            player.award(Bonus.MISSA, MISSA_POINTS);
        }
        lastCapturer = currentPlayer;
        return new CardPlayed(currentPlayer, card, List.copyOf(taken), darba, missa);
    }

    /**
     * Some capture always happened by now: 40 cards cannot all lie on a table that holds 10 ranks at most.
     */
    private List<GameEvent> settleDeck() {
        List<GameEvent> events = new ArrayList<>();
        if (!table.isEmpty()) {
            List<Card> leftovers = List.copyOf(table.values());
            players.get(lastCapturer).capture(leftovers);
            table.clear();
            events.add(new LeftoversTaken(lastCapturer, leftovers));
        }
        for (int i = 0; i < PLAYER_COUNT; i++) {
            int count = players.get(i).captured().size();
            if (count > MAJORITY_THRESHOLD) {
                int points = count - MAJORITY_THRESHOLD;
                players.get(i).award(Bonus.MAJORITY, points);
                events.add(new MajorityScored(i, count, points));
            }
        }
        return events;
    }

    private boolean deckIsFinished() {
        return deck.isEmpty() && handsAreEmpty();
    }

    private boolean handsAreEmpty() {
        return players.stream().allMatch(player -> player.hand().isEmpty());
    }

    private boolean targetReached() {
        return targetScore != NO_TARGET && players.stream().anyMatch(player -> player.score() >= targetScore);
    }

    private void requireRunning() {
        if (over) {
            throw new IllegalStateException("The match is over");
        }
    }

    public static int opponentOf(int player) {
        return PLAYER_COUNT - 1 - player;
    }

    public Rules rules() {
        return rules;
    }

    public boolean isOver() {
        return over;
    }

    public int currentPlayer() {
        return currentPlayer;
    }

    public PlayerState player(int index) {
        return players.get(index);
    }

    /** Sorted by rank. */
    public Collection<Card> table() {
        return Collections.unmodifiableCollection(table.values());
    }

    public int deckRemaining() {
        return deck.remaining();
    }

    /** Empty on the first turn of each deck. */
    public Optional<CardPlayed> lastPlay() {
        return Optional.ofNullable(lastPlay);
    }

    /** Empty on a draw. */
    public OptionalInt leader() {
        int difference = players.get(0).score() - players.get(1).score();
        if (difference == 0) {
            return OptionalInt.empty();
        }
        return OptionalInt.of(difference > 0 ? 0 : 1);
    }
}
