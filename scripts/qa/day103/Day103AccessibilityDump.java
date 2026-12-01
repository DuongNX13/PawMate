import android.app.UiAutomation;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.graphics.Rect;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Looper;
import android.os.SystemClock;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;

/** Observation only: deliberately contains no gesture injection or ACTION_CLICK. */
public final class Day103AccessibilityDump {
  static final AtomicReference<Throwable> writerFailure=new AtomicReference<>();
  static String esc(Object value){return value==null?"":value.toString().replace("&","&amp;").replace("\"","&quot;").replace("<","&lt;").replace(">","&gt;").replace("\n","&#10;").replace("\r","&#13;");}
  static JSONObject describe(AccessibilityNodeInfo n)throws Exception{
    JSONObject row=new JSONObject();if(n==null)return row.put("source_unavailable",true);
    Rect b=new Rect();n.getBoundsInScreen(b);
    return row.put("label",String.valueOf(n.getContentDescription())).put("text",String.valueOf(n.getText()))
      .put("class",String.valueOf(n.getClassName())).put("package",String.valueOf(n.getPackageName()))
      .put("window_id",n.getWindowId()).put("bounds",b.toShortString()).put("input_focus",n.isFocused())
      .put("accessibility_focus",n.isAccessibilityFocused()).put("enabled",n.isEnabled()).put("selected",n.isSelected())
      .put("clickable",n.isClickable()).put("visible",n.isVisibleToUser()).put("live_region",n.getLiveRegion())
      .put("state_description",String.valueOf(n.getStateDescription())).put("actions",String.valueOf(n.getActionList()));
  }
  static void node(StringBuilder out,AccessibilityNodeInfo n,int depth){
    if(n==null)return;if(depth>80)throw new IllegalStateException("TREE_DEPTH_EXCEEDED");
    Rect r=new Rect();n.getBoundsInScreen(r);
    out.append("<node text=\"").append(esc(n.getText())).append("\" content-desc=\"").append(esc(n.getContentDescription()))
      .append("\" resource-id=\"").append(esc(n.getViewIdResourceName())).append("\" class=\"").append(esc(n.getClassName()))
      .append("\" package=\"").append(esc(n.getPackageName())).append("\" hint=\"").append(esc(n.getHintText()))
      .append("\" enabled=\"").append(n.isEnabled()).append("\" focused=\"").append(n.isFocused())
      .append("\" accessibility-focused=\"").append(n.isAccessibilityFocused()).append("\" focusable=\"").append(n.isFocusable())
      .append("\" selected=\"").append(n.isSelected()).append("\" clickable=\"").append(n.isClickable())
      .append("\" visible=\"").append(n.isVisibleToUser()).append("\" live-region=\"").append(n.getLiveRegion())
      .append("\" state-description=\"").append(esc(n.getStateDescription())).append("\" actions=\"").append(esc(n.getActionList()))
      .append("\" window-id=\"").append(n.getWindowId()).append("\" bounds=\"[").append(r.left).append(',').append(r.top)
      .append("][").append(r.right).append(',').append(r.bottom).append("]\">");
    for(int i=0;i<n.getChildCount();i++)node(out,n.getChild(i),depth+1);out.append("</node>");
  }
  static void write(FileOutputStream stream,JSONObject row)throws Exception{
    synchronized(stream){stream.write((row.toString()+"\n").getBytes(StandardCharsets.UTF_8));stream.flush();}
  }
  static JSONObject metadata(String stage,Map<String,String> opts)throws Exception{
    return new JSONObject().put("stage",stage).put("run_id",opts.get("run-id")).put("case_id",opts.get("case-id"))
      .put("pid",android.os.Process.myPid()).put("device_uptime_ms",SystemClock.uptimeMillis()).put("device_wall_ms",System.currentTimeMillis());
  }
  static AccessibilityNodeInfo expectedRoot(UiAutomation ui,String expected){
    AccessibilityNodeInfo root=ui.getRootInActiveWindow();
    return root!=null&&expected.contentEquals(String.valueOf(root.getPackageName()))?root:null;
  }
  static void snapshot(UiAutomation ui,AccessibilityNodeInfo root,String output,Map<String,String> opts)throws Exception{
    StringBuilder xml=new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?><hierarchy collector=\"dont-suppress-accessibility\" run-id=\"")
      .append(esc(opts.get("run-id"))).append("\" case-id=\"").append(esc(opts.get("case-id")))
      .append("\" capture-start-uptime-ms=\"").append(SystemClock.uptimeMillis()).append("\">");
    node(xml,root,0);xml.append("<windows>");
    for(AccessibilityWindowInfo w:ui.getWindows()){
      Rect bounds=new Rect();w.getBoundsInScreen(bounds);
      xml.append("<window id=\"").append(w.getId()).append("\" active=\"").append(w.isActive())
        .append("\" focused=\"").append(w.isFocused()).append("\" type=\"").append(w.getType())
        .append("\" layer=\"").append(w.getLayer()).append("\" bounds=\"[").append(bounds.left).append(',').append(bounds.top)
        .append("][").append(bounds.right).append(',').append(bounds.bottom).append("]\">");
      node(xml,w.getRoot(),0);xml.append("</window>");
    }
    xml.append("</windows></hierarchy>");
    Day103SnapshotFile.publish(output,xml.toString());
  }
  public static void main(String[] args){
    int exit=0;UiAutomation ui=null;HandlerThread thread=null;FileOutputStream events=null;
    Map<String,String> opts=new HashMap<>();
    try{
      if(args.length<1||!(args[0].equals("snapshot")||args[0].equals("observe")))throw new IllegalArgumentException("snapshot|observe required");
      for(int i=1;i<args.length;i+=2){if(i+1>=args.length||!args[i].startsWith("--"))throw new IllegalArgumentException("Invalid CLI");opts.put(args[i].substring(2),args[i+1]);}
      for(String key:new String[]{"output","expected-package","run-id","case-id"})if(!opts.containsKey(key))throw new IllegalArgumentException("Missing "+key);
      long ready=Long.parseLong(opts.getOrDefault("ready-timeout-ms","5000"));
      long duration=Long.parseLong(opts.getOrDefault("observe-ms","0"));
      if(ready<0||ready>5000||duration<0||duration>180000)throw new IllegalArgumentException("Deadline outside contract");
      if(Looper.getMainLooper()==null)Looper.prepareMainLooper();
      thread=new HandlerThread("d103-capture");thread.start();
      Class<?> type=Class.forName("android.app.IUiAutomationConnection");
      Object connection=Class.forName("android.app.UiAutomationConnection").getConstructor().newInstance();
      ui=(UiAutomation)UiAutomation.class.getConstructor(Looper.class,type).newInstance(thread.getLooper(),connection);
      events=new FileOutputStream(opts.get("output")+".events.jsonl");write(events,metadata("CONNECTING",opts));
      UiAutomation.class.getMethod("connect",int.class).invoke(ui,UiAutomation.FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES);
      AccessibilityServiceInfo info=ui.getServiceInfo();info.flags|=AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS|AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS;ui.setServiceInfo(info);
      final FileOutputStream sink=events;
      ui.setOnAccessibilityEventListener(e->{try{
        write(sink,metadata("EVENT",opts).put("event_time",e.getEventTime()).put("type",AccessibilityEvent.eventTypeToString(e.getEventType()))
          .put("package",String.valueOf(e.getPackageName())).put("window",e.getWindowId()).put("text",String.valueOf(e.getText()))
          .put("description",String.valueOf(e.getContentDescription())).put("source",describe(e.getSource())));
      }catch(Throwable error){writerFailure.compareAndSet(null,error);}});
      final UiAutomation automation=ui;
      Day103RootReadiness.Clock clock=new Day103RootReadiness.Clock(){public long now(){return SystemClock.uptimeMillis();}public void sleep(long ms){SystemClock.sleep(ms);}};
      AccessibilityNodeInfo root=Day103RootReadiness.await(()->expectedRoot(automation,opts.get("expected-package")),clock,ready);
      if(root==null){write(events,metadata("ROOT_NOT_READY",opts).put("active_root",describe(ui.getRootInActiveWindow())));exit=2;}
      else{
        snapshot(ui,root,opts.get("output"),opts);write(events,metadata("READY",opts));System.out.println("D103_READY pid="+android.os.Process.myPid());System.out.flush();
        long deadline=clock.now()+duration;
        while(args[0].equals("observe")&&clock.now()<deadline){
          clock.sleep(Math.min(500,deadline-clock.now()));
          if(writerFailure.get()!=null)throw new IllegalStateException("EVENT_WRITE_FAILED",writerFailure.get());
          AccessibilityNodeInfo current=ui.getRootInActiveWindow();
          // Publish one atomic current tree. The host reads this fixed path in a
          // single adb command instead of listing and then reading checkpoints.
          if(current!=null)snapshot(ui,current,opts.get("output"),opts);
          else write(events,metadata("TRANSIENT_ROOT_UNAVAILABLE",opts));
        }
        AccessibilityNodeInfo last=ui.getRootInActiveWindow();
        if(last==null){write(events,metadata("ROOT_NOT_READY_AT_END",opts));exit=2;}else snapshot(ui,last,opts.get("output"),opts);
      }
    }catch(Throwable error){exit=3;System.err.println("D103_COLLECTOR_ERROR "+error);}
    finally{
      final UiAutomation cleanupUi=ui;final HandlerThread cleanupThread=thread;final FileOutputStream cleanupEvents=events;
      java.util.List<String> failures=Day103Cleanup.run(new String[]{"listener","drain","disconnect","join"},
        ()->{if(cleanupUi!=null)cleanupUi.setOnAccessibilityEventListener(null);},
        ()->{if(cleanupThread!=null){CountDownLatch drained=new CountDownLatch(1);if(!new Handler(cleanupThread.getLooper()).post(drained::countDown)||!drained.await(3,TimeUnit.SECONDS))throw new IllegalStateException("EVENT_DRAIN_TIMEOUT");}},
        ()->{if(cleanupUi!=null)UiAutomation.class.getMethod("disconnect").invoke(cleanupUi);},
        ()->{if(cleanupThread!=null){cleanupThread.quitSafely();cleanupThread.join(3000);if(cleanupThread.isAlive())throw new IllegalStateException("THREAD_JOIN_TIMEOUT");}});
      if(writerFailure.get()!=null){failures.add("writer: "+writerFailure.get());}
      if(!failures.isEmpty()){exit=4;System.err.println("D103_CLEANUP_ERROR "+failures);}
      try{if(events!=null)write(events,metadata("FINISHED",opts).put("exit_code",exit).put("cleanup_complete",failures.isEmpty()).put("cleanup_failures",failures.toString()));}
      catch(Throwable error){exit=4;System.err.println("D103_FINAL_WRITE_ERROR "+error);}
      // close is independent of the final record; host exit remains authoritative.
      java.util.List<String> closeFailures=Day103Cleanup.run(new String[]{"close"},()->{if(cleanupEvents!=null)cleanupEvents.close();});
      if(!closeFailures.isEmpty()){exit=4;System.err.println("D103_CLOSE_ERROR "+closeFailures);}
    }
    System.out.println(exit==0?"CAPTURED_REVIEW_REQUIRED":"D103_CAPTURE_FAILED exit="+exit);System.exit(exit);
  }
}
