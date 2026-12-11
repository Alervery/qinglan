[English](MAPS.en.md) | [简体中文](MAPS.md)

# 可选地图集成

公开 Release 的 APK 不包含百度或高德 SDK，不提供地图服务 Key，也不请求精确/粗略定位权限。打开地图入口会说明此限制；罗盘、排盘与 AI 不依赖地图 SDK。

项目自己的对接层保留在 `android/app/src/maps/java/`。取得对应服务商许可、确认自己的用途及隐私要求后，可用 `-PQINGLAN_MAPS=true` 构建。此选项会从服务商 Maven 仓库取得百度 8.2.0 和高德 11.2.100_loc11.2.100_sea9.8.1，加入地图页面、所需资源与权限。默认 `false`。不要把自己的 Key 放入 Git；按原生地图设置流程填写自己的 Key 与同意选项。

官方规则以当前服务商协议为准：[高德服务协议](https://lbs.amap.com/pages/terms)、[高德 Android SDK 概述](https://lbs.amap.com/api/android-sdk/summary)、[百度地图开放平台](https://lbsyun.baidu.com/)。高德区分个人研究学习与其他用途的许可，公开/商业使用不能据本项目 MIT 许可自动取得服务权利。项目没有代你接受协议、申请 Key、购买许可或提供作者账号。

本次默认无 SDK APK 已单独构建与验收。地图网络、定位与配额不在本次公开包验收范围。可选地图源码的编译结果单独列在 VERIFICATION.md，不当作已获得服务商授权或真实地图验收。
