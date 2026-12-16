package com.codingame.game;

/**
 * The message completes the sentence "$0 ...".
 */
public class InvalidMoveException extends Exception {
    private static final long serialVersionUID = 1L;

    public InvalidMoveException(String message) {
        super(message);
    }
}
