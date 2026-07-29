# bitmap-dashboard

Renders an e-paper dashboard to a BMP and serves it to an ESP8266, which pulls
one image every few hours and draws it. No browser anywhere in the pipeline.

Deployed on Vercel. See [lib/README.md](lib/README.md) for the architecture,
routes, local development and the known upstream breakages.

```
GET /image/one      BMP for the device (1-bit, 800x480)
GET /preview/one    the same pixels, unrotated, for checking layout
```

The client firmware lives in `../dashboard-client`.

## Display

Waveshare GDEW075T7, 800x480, black and white only, driven by
[GxEPD2](https://github.com/ZinggJM/GxEPD2) on an ESP8266.

Available colours for the 7-colour display, which the `art` config targets:

```
#FFFFFF
#000000
#008000 - green
#0000FF - blue
#FF0000 - red
#FFFF00 - yellow
#FFAA00 - orange
```

## References

- http://git.spritesserver.nl/espeink.git/
- https://github.com/Oliv4945/eink/blob/master/server/pixelserver.js
- https://spritesmods.com/?art=einkdisplay&page=7
- Weather icons: https://erikflowers.github.io/weather-icons/
- Weatherbit condition codes: https://www.weatherbit.io/api/codes
