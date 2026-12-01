package com.pawmate.qa.inputfixture;
import android.app.Activity;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.MotionEvent;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;

/** Separate QA APK; never bundled into PawMate. Observe input, never inject it. */
public final class InputFixture extends Activity {
  private int count; private boolean canary; private TextView counter;
  private void log(String type, String label) {
    try { Log.i("D103_NATIVE",new JSONObject().put("type",type).put("label",label).put("counter",count).put("uptime_ms",SystemClock.uptimeMillis()).toString()); }
    catch(Exception e){throw new IllegalStateException(e);}
  }
  @Override public void onCreate(Bundle saved){super.onCreate(saved);show(false);}
  private void show(boolean open) {
    canary=open;LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setPadding(32,120,32,64);
    TextView title=new TextView(this);title.setText(open?"Native TalkBack Canary":"Native fixture launcher");title.setTextSize(24);title.setAccessibilityHeading(true);layout.addView(title);
    counter=new TextView(this);counter.setText("COUNTER: "+count);counter.setTextSize(22);counter.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);layout.addView(counter);
    if(open)for(String label:new String[]{"Canary one","Canary two","Canary three"}){
      Button button=new Button(this);button.setText(label);button.setAllCaps(false);layout.addView(button,new LinearLayout.LayoutParams(-1,160));
      button.setOnClickListener(v->{count++;counter.setText("COUNTER: "+count);log("ACTION",label);});
    }else{Button openButton=new Button(this);openButton.setText("Open native canary");layout.addView(openButton);openButton.setOnClickListener(v->{count=0;show(true);});}
    setContentView(layout);log("SCREEN",open?"canary":"launcher");
  }
  @Override public void onBackPressed(){if(canary){show(false);log("BACK","launcher");}else super.onBackPressed();}
  @Override public boolean dispatchTouchEvent(MotionEvent e){
    try{Log.i("D103_NATIVE",new JSONObject().put("type","RAW_TOUCH").put("action",MotionEvent.actionToString(e.getAction())).put("source",e.getSource()).put("tool_type",e.getToolType(0)).put("pointer_count",e.getPointerCount()).put("down_time",e.getDownTime()).put("event_time",e.getEventTime()).put("x",e.getX()).put("y",e.getY()).toString());}
    catch(Exception error){throw new IllegalStateException(error);}
    return super.dispatchTouchEvent(e);
  }
}
