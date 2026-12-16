import java.util.Scanner;

/** Reads everything and never answers. */
public class SilentBot {

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            in.nextLine();
        }
    }
}
