#include <Arduino.h>
#include <GxEPD2_BW.h>
#include <Fonts/FreeMonoBold12pt7b.h>

GxEPD2_BW<GxEPD2_213_B72, GxEPD2_213_B72::HEIGHT> display(GxEPD2_213_B72(D8, D2, D4, D1));

void setup() {
  Serial.begin(115200);
  display.init(115200, true, 2, false);
  display.setRotation(1);
  display.setFont(&FreeMonoBold12pt7b);
  display.setTextColor(GxEPD_BLACK);
  display.setFullWindow();
  display.firstPage();
  do {
    display.fillScreen(GxEPD_WHITE);
    display.drawRect(0, 0, display.width(), display.height(), GxEPD_BLACK);
    display.setCursor(40, 70);
    display.print("Hola 2.13");
  } while (display.nextPage());
  display.hibernate();
  Serial.println("drawn");
}

void loop() {}
