[English](MAPS.en.md) | [简体中文](MAPS.md)

# Optional map integration

The public Release APK contains neither Baidu nor AMap SDKs, supplies no map-service key, and requests neither precise nor approximate location permission. Opening the map entry explains this limit. Compass, chart calculations, and AI do not depend on map SDKs.

The project's own adapter source remains in `android/app/src/maps/java/`. After obtaining the required provider rights and checking your usage/privacy obligations, build with `-PQINGLAN_MAPS=true`. This option obtains Baidu 8.2.0 and AMap 11.2.100_loc11.2.100_sea9.8.1 from provider Maven repositories and includes map screens, resources, and permissions. It defaults to `false`. Keep your keys out of Git; enter your own keys and consent choices through the native map settings flow.

Provider agreements govern use: [AMap terms](https://lbs.amap.com/pages/terms), [AMap Android SDK overview](https://lbs.amap.com/api/android-sdk/summary), and [Baidu Maps platform](https://lbsyun.baidu.com/). AMap distinguishes personal research/learning from other uses. This project's MIT license does not automatically grant public/commercial service rights. The project has not accepted agreements, requested keys, purchased licenses, or supplied author accounts on your behalf.

The default APK without map SDKs was built and checked separately. Map networking, location, and quotas are outside its verification scope. Optional map-source compilation is recorded separately in VERIFICATION.md; compilation is not proof of provider authorization or a real map-service acceptance test.
