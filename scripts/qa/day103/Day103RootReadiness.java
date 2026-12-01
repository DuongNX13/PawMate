/** Android-independent bounded readiness policy. */
public final class Day103RootReadiness {
  public interface Clock { long now(); void sleep(long millis) throws Exception; }
  public interface Probe<T> { T read() throws Exception; }
  public static <T> T await(Probe<T> probe, Clock clock, long timeout) throws Exception {
    long deadline=clock.now()+timeout;
    while(true){
      T root=probe.read();if(root!=null)return root;
      long remaining=deadline-clock.now();if(remaining<=0)return null;
      clock.sleep(Math.min(100,remaining));
    }
  }
}
