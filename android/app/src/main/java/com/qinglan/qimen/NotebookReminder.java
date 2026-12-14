package com.qinglan.qimen;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/** Schedules the app's existing scored windows; it does not calculate fortunes. */
public final class NotebookReminder extends BroadcastReceiver {
    private static final String ACTION="com.qinglan.qimen.NOTEBOOK_ALERT",CHANNEL="qinglan.notebook.goodtime.v1",PLAN="notebookNotificationPlan",SEEN="notebookNotificationSeen";
    static boolean allowed(Context context){NotificationManager manager=(NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE);return (manager==null||manager.areNotificationsEnabled())&&(Build.VERSION.SDK_INT<33||context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED);}
    static JSONObject status(Context context)throws Exception{return new JSONObject().put("allowed",allowed(context)).put("supported",true);}
    static synchronized JSONObject replace(Context context,Vault vault,JSONObject args)throws Exception{
        JSONArray source=args.optJSONArray("alerts");if(source==null)throw new IllegalArgumentException("请提供完整的提醒计划");if(source.length()>96)throw new IllegalArgumentException("吉时提醒数量过多");
        JSONArray valid=new JSONArray();long now=System.currentTimeMillis();
        for(int i=0;i<source.length();i++){
            JSONObject row=source.optJSONObject(i);if(row==null)continue;
            String id=row.optString("id"),title=row.optString("title"),body=row.optString("body");long at=row.optLong("at"),end=row.optLong("end");
            if(id.length()>140||id.isEmpty()||title.length()>100||body.length()>240||end<=now||end<=at||at>now+4L*86400000)continue;
            valid.put(new JSONObject().put("id",id).put("title",title).put("body",body).put("at",at).put("end",end));
        }
        if(source.length()!=valid.length())throw new IllegalArgumentException("吉时计划已过期，请重新生成");
        String next=valid.toString(),old=vault.get(PLAN,"[]");
        if(!next.equals(old)){
            JSONArray previous=new JSONArray(old);
            java.util.HashSet<String> keep=new java.util.HashSet<>();
            for(int i=0;i<valid.length();i++)keep.add(valid.getJSONObject(i).getString("id"));
            vault.put(PLAN,next);
            schedule(context,valid);
            for(int i=0;i<previous.length();i++){
                JSONObject row=previous.optJSONObject(i);
                if(row!=null&&!keep.contains(row.optString("id")))cancel(context,row.optString("id"));
            }
        }
        return new JSONObject().put("scheduled",valid.length()).put("allowed",allowed(context));
    }
    private static PendingIntent pending(Context context,String id){Intent intent=new Intent(context,NotebookReminder.class).setAction(ACTION).putExtra("id",id);return PendingIntent.getBroadcast(context,id.hashCode(),intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
    private static void cancel(Context context,String id){AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);if(manager!=null)manager.cancel(pending(context,id));}
    private static void schedule(Context context,JSONArray rows){AlarmManager manager=(AlarmManager)context.getSystemService(Context.ALARM_SERVICE);if(manager==null)return;long now=System.currentTimeMillis();for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row==null||row.optLong("end")<=now)continue;manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,Math.max(now+1000,row.optLong("at")),pending(context,row.optString("id")));}}
    @Override public void onReceive(Context context,Intent intent){
        if(Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())&&!UpgradeArchive.ready(context)){
            PendingResult pending=goAsync();
            new Thread(()->{
                try{UpgradeArchive.ensure(context);deliver(context,intent);}
                finally{pending.finish();}
            },"qinglan-reminders-upgrade").start();
            return;
        }
        deliver(context,intent);
    }
    private void deliver(Context context,Intent intent){
        try{
            Vault vault=new Vault(context);JSONArray rows=new JSONArray(vault.get(PLAN,"[]"));
            if(!ACTION.equals(intent.getAction())){schedule(context,rows);return;}
            String id=intent.getStringExtra("id");if(id==null||!allowed(context))return;
            long now=System.currentTimeMillis();JSONObject target=null;for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row!=null&&id.equals(row.optString("id"))){target=row;break;}}
            if(target==null||now>=target.optLong("end"))return;
            JSONArray seen=new JSONArray(vault.get(SEEN,"[]"));for(int i=0;i<seen.length();i++)if(id.equals(seen.optString(i)))return;
            seen.put(id);while(seen.length()>120)seen.remove(0);vault.put(SEEN,seen.toString());
            NotificationManager manager=(NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE);if(manager==null)return;
            NotificationChannel channel=new NotificationChannel(CHANNEL,"青岚吉时提醒",NotificationManager.IMPORTANCE_DEFAULT);channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);manager.createNotificationChannel(channel);
            Intent open=context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());PendingIntent content=open==null?null:PendingIntent.getActivity(context,0,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder notice=new Notification.Builder(context,CHANNEL).setSmallIcon(R.mipmap.ic_launcher).setContentTitle(target.optString("title")).setContentText(target.optString("body")).setStyle(new Notification.BigTextStyle().bigText(target.optString("body"))).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PUBLIC);
            if(content!=null)notice.setContentIntent(content);manager.notify(id.hashCode(),notice.build());
        }catch(Exception ignored){}
    }
}
