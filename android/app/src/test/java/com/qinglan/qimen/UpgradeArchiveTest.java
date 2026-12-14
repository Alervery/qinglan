package com.qinglan.qimen;

import java.io.File;
import java.nio.file.Files;
import java.util.zip.ZipFile;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import static org.junit.Assert.*;

public class UpgradeArchiveTest {
    @Rule public TemporaryFolder test=new TemporaryFolder();
    @Test public void capturesAppStateOnceBeforeTheMigrationAndKeepsOriginalBytes()throws Exception{
        File data=test.newFolder("data"),target=new File(test.getRoot(),"snapshot.zip");
        String[] names={"app_webview/Default/Local Storage/leveldb/000003.log","shared_prefs/qinglan.private.xml","app_webview/Default/IndexedDB/abc/file","app_webview/Default/Cache/resource"};
        for(String name:names){
            File file=new File(data,name);Files.createDirectories(file.getParentFile().toPath());
            Files.write(file.toPath(),new byte[]{5,8,13});
        }
        Files.write(new File(test.getRoot(),"snapshot.zip.part").toPath(),new byte[]{1});
        assertEquals(3,UpgradeArchive.capture(data,target));
        Files.write(new File(data,names[1]).toPath(),new byte[]{0});
        assertEquals(-1,UpgradeArchive.capture(data,target));
        try(ZipFile zip=new ZipFile(target)){
            assertNull(zip.getEntry(names[3]));
            assertEquals(5,zip.getInputStream(zip.getEntry(names[1])).read());
            assertEquals(3,zip.size());
        }
    }
}
