package com.qinglan.qimen;

import android.content.pm.ActivityInfo;
import java.io.File;
import javax.xml.parsers.DocumentBuilderFactory;
import org.junit.Test;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import static org.junit.Assert.*;

public class ActivityContractTest {
    private Element activity(String name)throws Exception{
        File file=new File("src/main/AndroidManifest.xml");if(!file.exists())file=new File("app/src/main/AndroidManifest.xml");assertTrue(file.exists());
        DocumentBuilderFactory factory=DocumentBuilderFactory.newInstance();factory.setNamespaceAware(true);
        NodeList list=factory.newDocumentBuilder().parse(file).getElementsByTagName("activity");
        for(int i=0;i<list.getLength();i++){Element element=(Element)list.item(i);if(name.equals(element.getAttributeNS("http://schemas.android.com/apk/res/android","name")))return element;}
        throw new AssertionError("Missing activity "+name);
    }
    private int handled(Element element){
        String flags=element.getAttributeNS("http://schemas.android.com/apk/res/android","configChanges");int mask=0;
        for(String flag:flags.split("\\|")){switch(flag){case "screenLayout":mask|=ActivityInfo.CONFIG_SCREEN_LAYOUT;break;case "smallestScreenSize":mask|=ActivityInfo.CONFIG_SMALLEST_SCREEN_SIZE;break;case "screenSize":mask|=ActivityInfo.CONFIG_SCREEN_SIZE;break;case "orientation":mask|=ActivityInfo.CONFIG_ORIENTATION;break;case "density":mask|=ActivityInfo.CONFIG_DENSITY;break;default:break;}}
        return mask;
    }
    @Test public void mainHandlesObservedMagicVs3FoldFlagsWithoutActivityRecreation()throws Exception{
        int actual=handled(activity(".MainActivity"));assertEquals(0,0x900&~actual);
        assertTrue((actual&ActivityInfo.CONFIG_DENSITY)!=0);
    }
    @Test public void mapKeepsItsViewDuringTheSameFoldTransition()throws Exception{assertEquals(0,0x900&~handled(activity(".MapActivity")));}
    @Test public void launcherReusesTopMainInsteadOfAddingAnotherWebView()throws Exception{assertEquals("singleTop",activity(".MainActivity").getAttributeNS("http://schemas.android.com/apk/res/android","launchMode"));}
}
