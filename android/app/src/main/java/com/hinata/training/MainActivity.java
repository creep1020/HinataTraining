package com.hinata.training;
import android.app.*;import android.os.*;import android.content.*;import android.webkit.*;import android.net.Uri;
public class MainActivity extends Activity {
 private static final int PICK_AUDIO=2041;
 private ValueCallback<Uri[]> audioFiles;
 @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
   super.onActivityResult(requestCode,resultCode,data);
   if(requestCode!=PICK_AUDIO)return;
   if(audioFiles==null)return;
   Uri[] result=null;
   if(resultCode==RESULT_OK&&data!=null){
     if(data.getClipData()!=null){
       int n=data.getClipData().getItemCount();
       result=new Uri[n];
       for(int i=0;i<n;i++)result[i]=data.getClipData().getItemAt(i).getUri();
     }else if(data.getData()!=null){
       result=new Uri[]{data.getData()};
     }
   }
   audioFiles.onReceiveValue(result);
   audioFiles=null;
 }
 @Override public void onBackPressed(){
   if(audioFiles!=null){audioFiles.onReceiveValue(null);audioFiles=null;}
   super.onBackPressed();
 }
 public void onCreate(Bundle b){super.onCreate(b); WebView w=new WebView(this);setContentView(w);w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);w.setWebChromeClient(new WebChromeClient(){
  @Override public boolean onShowFileChooser(WebView webView,ValueCallback<Uri[]> callback,FileChooserParams params){
    if(audioFiles!=null){audioFiles.onReceiveValue(null);}
    audioFiles=callback;
    try{
      Intent pick=new Intent(Intent.ACTION_GET_CONTENT);
      pick.addCategory(Intent.CATEGORY_OPENABLE);
      pick.setType("audio/*");
      pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
      startActivityForResult(Intent.createChooser(pick,"운동 음악 선택"),PICK_AUDIO);
    }catch(Exception ex){
      audioFiles.onReceiveValue(null);audioFiles=null;
      android.widget.Toast.makeText(MainActivity.this,"음악 파일 선택창을 열 수 없습니다.",android.widget.Toast.LENGTH_LONG).show();
    }
    return true;
  }
 });w.addJavascriptInterface(new Bridge(),"NativeRest");w.loadUrl("file:///android_asset/index.html");if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},1);}
 PendingIntent alarm(){return PendingIntent.getBroadcast(this,1,new Intent(this,RestReceiver.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 class Bridge {@JavascriptInterface public void schedule(String t){long time=Long.parseLong(t);AlarmManager a=(AlarmManager)getSystemService(ALARM_SERVICE);if(Build.VERSION.SDK_INT<31||a.canScheduleExactAlarms())a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,alarm());else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,alarm());} @JavascriptInterface public void cancel(){((AlarmManager)getSystemService(ALARM_SERVICE)).cancel(alarm());}}
}