package com.qinglan.qimen;

import android.content.Context;
import android.util.Log;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

/** One pre-migration snapshot, inside the app sandbox. The Android Keystore key never leaves the device. */
final class UpgradeArchive {
    private static final String FILE="qinglan-before-records-v1.zip";
    private static final String[] SOURCES={
        "shared_prefs/qinglan.private.xml","shared_prefs/qinglan.private.xml.bak",
        "app_webview/Default/Local Storage","app_webview/Default/IndexedDB",
        "app_webview/Default/Session Storage","app_webview/Default/databases"
    };
    private UpgradeArchive(){}
    static boolean ready(Context context){return new File(context.getNoBackupFilesDir(),FILE).isFile();}
    static boolean ensure(Context context){
        try{
            int count=capture(context.getDataDir(),new File(context.getNoBackupFilesDir(),FILE));
            if(count>=0)Log.i("QinglanBackup",context.getPackageName()+" verified entries="+count);
            return true;
        }catch(Exception error){
            Log.w("QinglanBackup",context.getPackageName()+" pending "+error.getClass().getSimpleName());
            return false;
        }
    }
    static synchronized int capture(File directory,File target)throws IOException{
        if(target.isFile())return -1;
        File temp=new File(target.getParentFile(),target.getName()+".part");
        byte[] buffer=new byte[32768];
        int count=0;
        try{
            try(FileOutputStream file=new FileOutputStream(temp);
                ZipOutputStream zip=new ZipOutputStream(new BufferedOutputStream(file))){
                for(String source:SOURCES)count+=add(new File(directory,source),source,zip,buffer);
                zip.finish();zip.flush();file.getFD().sync();
            }
            int checked=0;
            try(ZipInputStream zip=new ZipInputStream(new BufferedInputStream(Files.newInputStream(temp.toPath())))){
                while(zip.getNextEntry()!=null){
                    while(zip.read(buffer)!=-1){ /* read through the CRC */ }
                    checked++;
                }
            }
            if(checked!=count)throw new IOException("Incomplete local backup");
            Files.move(temp.toPath(),target.toPath(),StandardCopyOption.ATOMIC_MOVE);
            return count;
        }finally{Files.deleteIfExists(temp.toPath());}
    }
    private static int add(File file,String path,ZipOutputStream zip,byte[] buffer)throws IOException{
        if(!file.exists()||Files.isSymbolicLink(file.toPath()))return 0;
        if(file.isDirectory()){
            File[] children=file.listFiles();
            if(children==null)throw new IOException("Unreadable storage directory");
            int count=0;
            for(File child:children)count+=add(child,path+"/"+child.getName(),zip,buffer);
            return count;
        }
        if(!file.isFile())return 0;
        zip.putNextEntry(new ZipEntry(path));
        try(InputStream input=Files.newInputStream(file.toPath())){
            int n;while((n=input.read(buffer))!=-1)zip.write(buffer,0,n);
        }
        zip.closeEntry();return 1;
    }
}
