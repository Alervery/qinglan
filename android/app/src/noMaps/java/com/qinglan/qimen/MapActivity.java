package com.qinglan.qimen;

import android.app.Activity;
import android.os.Bundle;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;

/** Public default: no proprietary map SDK or location access. */
public final class MapActivity extends Activity {
    static MapActivity current;
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);layout.setPadding(40,60,40,40);
        TextView text=new TextView(this);text.setTextSize(18);text.setText("本公开版未包含地图 SDK。\n\n罗盘、离线排盘和 AI 可正常使用。需要地图套盘时，请先取得服务商授权，再按仓库说明自行构建可选地图版本。项目不提供或转授地图服务许可。");
        layout.addView(text);Button back=new Button(this);back.setText("返回青岚");back.setOnClickListener(v->finish());layout.addView(back);setContentView(layout);
    }
    void updateSnapshot(JSONObject input) {}
}
