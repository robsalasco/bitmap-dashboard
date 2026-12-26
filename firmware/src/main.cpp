#include <Arduino.h>
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <GxEPD2_BW.h>
#include "secrets.h"

GxEPD2_BW<GxEPD2_213_B72, GxEPD2_213_B72::HEIGHT> display(GxEPD2_213_B72(D8, D2, D4, D1));

constexpr uint16_t IMG_W = 250;
constexpr uint16_t IMG_H = 122;
constexpr uint16_t ROW_BYTES = 32;
constexpr uint16_t BMP_HEADER = 62;
constexpr unsigned long REFRESH_MS = 300000;
constexpr unsigned long RETRY_MS = 30000;
constexpr unsigned long READ_TIMEOUT_MS = 10000;

static uint8_t img[ROW_BYTES * IMG_H];

static uint32_t le32(const uint8_t* p) { return p[0] | (p[1] << 8) | (p[2] << 16) | ((uint32_t)p[3] << 24); }
static uint16_t le16(const uint8_t* p) { return p[0] | (p[1] << 8); }

static bool readFully(WiFiClient* s, uint8_t* dst, size_t len) {
  size_t got = 0;
  unsigned long start = millis();
  while (got < len && millis() - start < READ_TIMEOUT_MS) {
    int n = s->read(dst + got, len - got);
    if (n > 0) {
      got += n;
      start = millis();
    } else {
      delay(1);
    }
  }
  return got == len;
}

static bool connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return true;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < 20000) delay(200);
  Serial.println(WiFi.status() == WL_CONNECTED ? "wifi ok" : "wifi failed");
  return WiFi.status() == WL_CONNECTED;
}

static bool fetchImage() {
  WiFiClient client;
  HTTPClient http;
  if (!http.begin(client, IMAGE_URL)) return false;
  int code = http.GET();
  Serial.printf("http %d\n", code);
  if (code != 200) {
    http.end();
    return false;
  }
  if (http.getSize() != (int)(BMP_HEADER + sizeof(img))) {
    Serial.println("unexpected size");
    http.end();
    return false;
  }
  WiFiClient* s = http.getStreamPtr();
  uint8_t hdr[BMP_HEADER];
  bool ok = readFully(s, hdr, BMP_HEADER) && hdr[0] == 'B' && hdr[1] == 'M' &&
            le32(hdr + 10) == BMP_HEADER && le32(hdr + 18) == IMG_W &&
            (int32_t)le32(hdr + 22) == -(int32_t)IMG_H && le16(hdr + 28) == 1;
  if (!ok) Serial.println("bad bmp header");
  ok = ok && readFully(s, img, sizeof(img));
  http.end();
  if (!ok) return false;
  for (size_t i = 0; i < sizeof(img); i++) img[i] = ~img[i];
  return true;
}

static void draw() {
  display.setFullWindow();
  display.firstPage();
  do {
    display.fillScreen(GxEPD_WHITE);
    display.drawBitmap(0, 0, img, IMG_W, IMG_H, GxEPD_BLACK);
  } while (display.nextPage());
  Serial.println("drawn");
}

void setup() {
  Serial.begin(115200);
  display.init(115200, true, 2, false);
  display.setRotation(1);
}

void loop() {
  bool ok = connectWifi() && fetchImage();
  if (ok) draw();
  delay(ok ? REFRESH_MS : RETRY_MS);
}
