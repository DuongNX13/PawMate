import java.util.ArrayList;
import java.util.List;

/** Each cleanup stage must run even when a previous stage failed. */
public final class Day103Cleanup {
  public interface Step { void run() throws Exception; }
  public static List<String> run(String[] names, Step... steps) {
    if (names.length != steps.length) throw new IllegalArgumentException("stage count");
    List<String> failures = new ArrayList<>();
    for (int i=0;i<steps.length;i++) {
      try { steps[i].run(); }
      catch (Throwable failure) { failures.add(names[i]+": "+failure); }
    }
    return failures;
  }
}
