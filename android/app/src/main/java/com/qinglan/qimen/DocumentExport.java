package com.qinglan.qimen;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import java.io.BufferedOutputStream;
import java.io.OutputStream;
import java.util.UUID;
import org.json.JSONObject;

/** A write capability exists only after the user chooses a destination.
 * The web page cannot supply a filesystem path or a content URI. */
final class DocumentExport {
    static final int CREATE=7105;
    private final MainActivity activity;
    private String request,id;
    private Uri target;
    private long size,written;
    private OutputStream file;

    DocumentExport(MainActivity activity){this.activity=activity;}
    void create(String requestId,JSONObject args){
        activity.runOnUiThread(()->{
            if(request!=null){activity.reply(requestId,null,"请先完成上一份文件的保存");return;}
            try{
                close();
                String name=args.getString("name"),mime=args.getString("type");
                boolean json="application/json".equals(mime)&&name.endsWith(".json");
                boolean svg="image/svg+xml".equals(mime)&&name.endsWith(".svg");
                size=args.getLong("size");
                if(!(json||svg)||name.length()>150||name.contains("/")||name.contains("\\")||size<0||size>256L*1024*1024)throw new IllegalArgumentException();
                Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name);
                request=requestId;activity.startActivityForResult(intent,CREATE);
            }catch(Exception failure){request=null;activity.reply(requestId,null,"请确认可保存文件的位置和可用空间");}
        });
    }
    synchronized void chosen(int resultCode,Intent data){
        if(request==null)return;
        String pending=request;request=null;
        Uri uri=data==null?null:data.getData();
        if(resultCode!=Activity.RESULT_OK||uri==null||!activity.isLocalPage()){
            activity.reply(pending,new JSONObject(),null);return;
        }
        try{
            if(!"content".equals(uri.getScheme()))throw new IllegalArgumentException();
            target=uri;id=UUID.randomUUID().toString();written=0;
            activity.reply(pending,new JSONObject().put("id",id),null);
        }catch(Exception error){close();activity.reply(pending,null,"此位置不能保存文件");}
    }
    synchronized JSONObject accept(String method,JSONObject args)throws Exception{
        if(id==null||!id.equals(args.optString("id")))throw new IllegalStateException("保存请求已结束");
        try{
            if("document.cancel".equals(method)){close();return new JSONObject();}
            if("document.finish".equals(method)){
                if(written!=size)throw new IllegalStateException();
                if(file!=null)file.close();
                close();return new JSONObject().put("written",written);
            }
            String bytes=args.getString("bytes");
            if(bytes.length()>262144||args.getLong("start")!=written)throw new IllegalArgumentException();
            byte[] part=Base64.decode(bytes,Base64.NO_WRAP);
            if(written+part.length>size)throw new IllegalArgumentException();
            if(file==null){
                OutputStream stream=activity.getContentResolver().openOutputStream(target,"wt");
                if(stream==null)throw new IllegalStateException();
                file=new BufferedOutputStream(stream);
            }
            file.write(part);written+=part.length;
            return new JSONObject().put("written",written);
        }catch(Exception failure){close();throw new IllegalStateException("文件未能完整保存，请检查所选位置和可用空间");}
    }
    synchronized void close(){
        if(file!=null)try{file.close();}catch(Exception ignored){}
        target=null;id=null;file=null;
    }
}
