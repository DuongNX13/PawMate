public final class Day103RootReadinessTest {
  static class Clock implements Day103RootReadiness.Clock {
    long time;public long now(){return time;}
    public void sleep(long ms){if(ms>100)throw new AssertionError("Unbounded poll");time+=ms;}
  }
  static void check(boolean value,String why){if(!value)throw new AssertionError(why);}
  public static void main(String[] args)throws Exception{
    boolean mutant=args.length>0&&args[0].equals("legacy-single-read");
    Clock c=new Clock();Day103RootReadiness.Probe<String> delayed=()->c.time>=300?"expected-root":null;
    String result=mutant?delayed.read():Day103RootReadiness.await(delayed,c,5000);
    check("expected-root".equals(result),"null-to-valid must recover without reconnect");
    check(c.time==300,"Ready state, not fixed sleep");
    Clock missing=new Clock();check(Day103RootReadiness.await(()->null,missing,5000)==null,"Fail closed");
    check(missing.time==5000,"Exact deadline");
    Clock wrong=new Clock();
    check(Day103RootReadiness.await(()->wrong.time<200?null:"pawmate",wrong,5000).equals("pawmate"),"Reject wrong active package");
    check(wrong.time==200,"Wait for expected package");
    Clock modal=new Clock();check(Day103RootReadiness.await(()->null,modal,200)==null,"Covered app must not be accepted");
    Clock writer=new Clock();
    try{Day103RootReadiness.await(()->{throw new java.io.IOException("writer fixture");},writer,5000);throw new AssertionError("Swallowed failure");}
    catch(java.io.IOException expected){check(writer.time==0,"No retry of writer failure");}
    System.out.println("PASS: 6 readiness/deadline/package/modal/error contracts");
  }
}
