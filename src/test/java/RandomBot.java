import java.util.Random;
import java.util.Scanner;

public class RandomBot {

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        Random random = new Random();
        int playerId = in.nextInt();

        while (in.hasNextInt()) {
            int myScore = in.nextInt();
            int oppScore = in.nextInt();
            int deckRemaining = in.nextInt();

            int handCount = in.nextInt();
            String[] hand = new String[handCount];
            for (int i = 0; i < handCount; i++) {
                hand[i] = in.nextInt() + " " + in.next();
            }

            int tableCount = in.nextInt();
            for (int i = 0; i < tableCount; i++) {
                int rank = in.nextInt();
                String suit = in.next();
            }
            in.nextLine();
            String lastAction = in.nextLine();

            System.out.println("PLAY " + hand[random.nextInt(handCount)]);
        }
    }
}
