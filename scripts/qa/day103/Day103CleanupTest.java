import java.util.ArrayList;
import java.util.List;

public final class Day103CleanupTest {
  public static void main(String[] args) throws Exception {
    boolean legacy=args.length>0;
    for (int failed=0;failed<4;failed++) {
      final int broken=failed;
      List<Integer> ran=new ArrayList<>();
      Day103Cleanup.Step[] steps=new Day103Cleanup.Step[4];
      for(int i=0;i<4;i++){final int stage=i;steps[i]=()->{ran.add(stage);if(stage==broken)throw new java.io.IOException("writer/drain/disconnect fixture");};}
      if(legacy){try{for(Day103Cleanup.Step step:steps)step.run();}catch(Exception ignored){}}
      else if(Day103Cleanup.run(new String[]{"drain","disconnect","join","close"},steps).size()!=1)throw new AssertionError("failure lost");
      if(!ran.equals(List.of(0,1,2,3)))throw new AssertionError("cleanup skipped stages: "+ran);
    }
    System.out.println("PASS cleanup failure in each stage preserves remaining cleanup");
  }
}
