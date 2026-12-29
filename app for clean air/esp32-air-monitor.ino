/*
 * DIY AIR QUALITY MONITOR - ESP32
 * Мониторинг на качеството на въздуха с Bluetooth връзка
 * 
 * Сензори:
 * - PMS5003: PM2.5 и PM10
 * - CCS811: CO2 и VOC
 * - DHT22: Температура и влажност
 */

#include <Wire.h>
#include <Adafruit_CCS811.h>
#include <DHT.h>
#include <SoftwareSerial.h>
#include <BluetoothSerial.h>

// === КОНФИГУРАЦИЯ НА ПИНОВЕТЕ ===
#define DHT_PIN 4          // DHT22 data pin
#define DHT_TYPE DHT22     // DHT sensor type
#define PMS_RX_PIN 16      // PMS5003 TX -> ESP32 RX
#define PMS_TX_PIN 17      // PMS5003 RX -> ESP32 TX
#define CCS811_WAKE_PIN 5  // CCS811 WAKE pin (optional)

// === ИНИЦИАЛИЗАЦИЯ НА СЕНЗОРИТЕ ===
DHT dht(DHT_PIN, DHT_TYPE);
Adafruit_CCS811 ccs;
SoftwareSerial pmsSerial(PMS_RX_PIN, PMS_TX_PIN);
BluetoothSerial SerialBT;

// === СТРУКТУРА ЗА ДАННИ ОТ PMS5003 ===
struct pms5003data {
  uint16_t framelen;
  uint16_t pm10_standard, pm25_standard, pm100_standard;
  uint16_t pm10_env, pm25_env, pm100_env;
  uint16_t particles_03um, particles_05um, particles_10um, particles_25um, particles_50um, particles_100um;
  uint16_t unused;
  uint16_t checksum;
};

struct pms5003data pmsData;

// === ПРОМЕНЛИВИ ЗА ДАННИ ===
float temperature = 0;
float humidity = 0;
uint16_t pm25 = 0;
uint16_t pm10 = 0;
uint16_t co2 = 0;
uint16_t voc = 0;
int aqi = 0;

// === SETUP ===
void setup() {
  Serial.begin(115200);
  SerialBT.begin("ESP32_AirMonitor"); // Bluetooth име
  
  Serial.println("=== СТАРТИРАНЕ НА ВЪЗДУШНА СТАНЦИЯ ===");
  
  // Инициализация на DHT22
  dht.begin();
  Serial.println("✓ DHT22 инициализиран");
  
  // Инициализация на PMS5003
  pmsSerial.begin(9600);
  Serial.println("✓ PMS5003 инициализиран");
  
  // Инициализация на CCS811
  if (!ccs.begin()) {
    Serial.println("✗ CCS811 не е намерен!");
  } else {
    // Изчакване на загряване на сензора
    while (!ccs.available());
    Serial.println("✓ CCS811 инициализиран");
  }
  
  Serial.println("\n🔵 Bluetooth активен: ESP32_AirMonitor");
  Serial.println("📱 Свържете се от телефона!\n");
}

// === ГЛАВЕН ЦИКЪЛ ===
void loop() {
  // Четене от DHT22
  readDHT22();
  
  // Четене от PMS5003
  readPMS5003();
  
  // Четене от CCS811
  readCCS811();
  
  // Изчисление на AQI
  calculateAQI();
  
  // Изпращане на данни през Bluetooth
  sendDataViaBluetooth();
  
  // Показване в Serial Monitor
  printDataToSerial();
  
  // Изчакване 3 секунди
  delay(3000);
}

// === ЧЕТЕНЕ ОТ DHT22 ===
void readDHT22() {
  humidity = dht.readHumidity();
  temperature = dht.readTemperature();
  
  // Проверка за грешки
  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("✗ Грешка при четене от DHT22");
    humidity = 0;
    temperature = 0;
  }
}

// === ЧЕТЕНЕ ОТ PMS5003 ===
void readPMS5003() {
  if (readPMSdata(&pmsSerial)) {
    pm25 = pmsData.pm25_env;
    pm10 = pmsData.pm10_env;
  } else {
    Serial.println("✗ Грешка при четене от PMS5003");
  }
}

// === ФУНКЦИЯ ЗА ПАРСИРАНЕ НА PMS5003 ДАННИ ===
boolean readPMSdata(Stream *s) {
  if (!s->available()) {
    return false;
  }
  
  // Търсене на начален байт
  if (s->peek() != 0x42) {
    s->read();
    return false;
  }
 
  // Четене на данните
  if (s->available() < 32) {
    return false;
  }
    
  uint8_t buffer[32];    
  uint16_t sum = 0;
  s->readBytes(buffer, 32);
 
  // Проверка на checksum
  for (uint8_t i = 0; i < 30; i++) {
    sum += buffer[i];
  }
 
  uint16_t buffer_checksum = buffer[30] << 8 | buffer[31];
  if (sum != buffer_checksum) {
    return false;
  }
    
  // Извличане на данните
  pmsData.pm25_env = buffer[12] << 8 | buffer[13];
  pmsData.pm10_env = buffer[10] << 8 | buffer[11];
  
  return true;
}

// === ЧЕТЕНЕ ОТ CCS811 ===
void readCCS811() {
  if (ccs.available()) {
    // Задаване на температура и влажност за компенсация
    if (!isnan(temperature) && !isnan(humidity)) {
      ccs.setEnvironmentalData(humidity, temperature);
    }
    
    if (!ccs.readData()) {
      co2 = ccs.geteCO2();
      voc = ccs.getTVOC();
    } else {
      Serial.println("✗ Грешка при четене от CCS811");
    }
  }
}

// === ИЗЧИСЛЕНИЕ НА AQI (ОПРОСТЕНА ФОРМУЛА) ===
void calculateAQI() {
  // AQI базиран на PM2.5 (US EPA формула)
  float pm25_float = pm25;
  
  if (pm25_float <= 12.0) {
    aqi = map(pm25_float, 0, 12, 0, 50);
  } else if (pm25_float <= 35.4) {
    aqi = map(pm25_float, 12.1, 35.4, 51, 100);
  } else if (pm25_float <= 55.4) {
    aqi = map(pm25_float, 35.5, 55.4, 101, 150);
  } else if (pm25_float <= 150.4) {
    aqi = map(pm25_float, 55.5, 150.4, 151, 200);
  } else if (pm25_float <= 250.4) {
    aqi = map(pm25_float, 150.5, 250.4, 201, 300);
  } else {
    aqi = map(pm25_float, 250.5, 500, 301, 500);
  }
  
  // Допълнителна корекция според CO2 и VOC
  if (co2 > 1000) aqi += 20;
  if (voc > 220) aqi += 15;
  
  // Ограничаване на AQI
  if (aqi > 500) aqi = 500;
  if (aqi < 0) aqi = 0;
}

// === ИЗПРАЩАНЕ НА ДАННИ ПРЕЗ BLUETOOTH ===
void sendDataViaBluetooth() {
  // Формат: JSON
  String jsonData = "{";
  jsonData += "\"aqi\":" + String(aqi) + ",";
  jsonData += "\"pm25\":" + String(pm25) + ",";
  jsonData += "\"pm10\":" + String(pm10) + ",";
  jsonData += "\"co2\":" + String(co2) + ",";
  jsonData += "\"voc\":" + String(voc) + ",";
  jsonData += "\"humidity\":" + String(humidity, 1) + ",";
  jsonData += "\"temperature\":" + String(temperature, 1);
  jsonData += "}\n";
  
  SerialBT.print(jsonData);
}

// === ПОКАЗВАНЕ В SERIAL MONITOR ===
void printDataToSerial() {
  Serial.println("\n=== ПОКАЗАНИЯ ОТ СЕНЗОРИТЕ ===");
  Serial.print("🌡️  Температура: "); Serial.print(temperature); Serial.println(" °C");
  Serial.print("💧 Влажност: "); Serial.print(humidity); Serial.println(" %");
  Serial.print("💨 PM2.5: "); Serial.print(pm25); Serial.println(" μg/m³");
  Serial.print("🌫️  PM10: "); Serial.print(pm10); Serial.println(" μg/m³");
  Serial.print("⚗️  CO2: "); Serial.print(co2); Serial.println(" ppm");
  Serial.print("🧪 VOC: "); Serial.print(voc); Serial.println(" ppb");
  Serial.print("📊 AQI: "); Serial.print(aqi);
  
  // AQI категория
  if (aqi <= 50) Serial.println(" - Отличен ✅");
  else if (aqi <= 100) Serial.println(" - Добър ✅");
  else if (aqi <= 150) Serial.println(" - Умерен ⚠️");
  else if (aqi <= 200) Serial.println(" - Нездравословен ❌");
  else Serial.println(" - Опасен ⛔");
  
  Serial.println("===============================\n");
}
