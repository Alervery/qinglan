package com.qinglan.qimen;

import org.json.JSONObject;

final class ModelCompletion {
    private ModelCompletion() {}
    static void check(JSONObject envelope,JSONObject choice,JSONObject delta){
        if(!envelope.isNull("error")||"failed".equals(envelope.optString("status"))||"error".equals(envelope.optString("type"))){
            throw new IllegalStateException("模型服务返回错误");
        }
        if("incomplete".equals(envelope.optString("status"))||
           choice!=null&&"length".equals(choice.optString("finish_reason"))||
           "max_tokens".equals(envelope.optString("stop_reason"))||
           delta!=null&&"max_tokens".equals(delta.optString("stop_reason"))){
            throw new IllegalStateException("模型输出未完成，请缩小本次问题后重试");
        }
    }
}
