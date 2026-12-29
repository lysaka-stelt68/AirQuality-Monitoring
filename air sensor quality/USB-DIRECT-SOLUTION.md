# 📱 ДИРЕКТНО USB TYPE-C РЕШЕНИЕ ЗА ВЪЗДУШЕН МОНИТОР
## Минимален хардуер + Мобилно приложение

---

## 🎯 ИДЕЯТА

Вместо ESP32 и Bluetooth, използваме:
- **Само сензор** (PMS5003 за PM2.5/PM10)
- **USB-Serial адаптер** (CH340 или CP2102)
- **USB OTG кабел** (Type-C към Micro USB)
- **Мобилно приложение** (React Native с USB Serial)

**ОБЩА ЦЕНА: 15-20 лв!** 💰

---

## 📦 КАКВО ДА КУПИШ (минимален списък)

### 1️⃣ **PMS5003 Сензор**
- **Цена:** 25-30 лв
- **Къде:** AliExpress
- **Забележка:** Купи с 8-pin кабел
- 🔗 Търси: "PMS5003 Air Quality Sensor with cable"

### 2️⃣ **USB-Serial адаптер (CH340 или CP2102)**
- **Цена:** 3-5 лв ⭐ ЕВТИНО!
- **Къде:** AliExpress
- **Модел:** CH340G USB to TTL Serial Adapter
- 🔗 Търси: "CH340G USB to TTL"
- ⚠️ **ВАЖНО:** Избери модел с **Micro USB** порт (по-лесно за свързване)

### 3️⃣ **USB OTG адаптер**
- **Цена:** 2-3 лв
- **Къде:** Всеки електронен магазин, AliExpress
- **Тип:** USB Type-C (female) към Micro USB (male)
- 🔗 Търси: "USB Type-C OTG adapter"
- **Забележка:** Повечето Android телефони имат OTG поддръжка

### 4️⃣ **Jumper wires (female-female)**
- **Цена:** 2-3 лв
- **Брой:** 5 броя (VCC, GND, TX, RX, SET)
- **Къде:** AliExpress, local.bg

### 5️⃣ **Power Bank** (за захранване на сензора)
- **Цена:** Вече имаш или 15 лв
- **Забележка:** PMS5003 трябва 5V, телефонът може да не дава достатъчно ток

---

## 💰 ОБЩА ЦЕНА: ~35-40 лв (БЕЗ power bank)

Ако имаш power bank → **само 20-25 лв!**

---

## 🔌 КАК СЕ СВЪРЗВА

```
┌─────────────┐
│  PMS5003    │
│  Сензор     │
└─────┬───────┘
      │ (8-pin кабел)
      │
      ▼
┌─────────────────┐
│  CH340 Адаптер  │
│  USB-Serial     │
└────────┬────────┘
         │ (Micro USB)
         │
         ▼
┌─────────────────┐
│  USB OTG        │
│  Адаптер        │
└────────┬────────┘
         │ (USB Type-C)
         │
         ▼
┌─────────────────┐
│  📱 ТЕЛЕФОН     │
│  Android        │
└─────────────────┘
```

---

## 🔧 СВЪРЗВАНЕ СТЪПКА ПО СТЪПКА

### **Стъпка 1: Свържи PMS5003 към CH340**

```
PMS5003          CH340 Адаптер
──────────────────────────────
Pin 1 (VCC)  →   5V или VCC
Pin 2 (GND)  →   GND
Pin 5 (TX)   →   RX
Pin 4 (RX)   →   TX (не се използва)
Pin 3 (SET)  →   (оставаш празен)
```

**ВАЖНО:** 
- TX от PMS5003 → RX на CH340
- VCC трябва 5V (някои CH340 имат 5V pin, други 3.3V)
- Ако CH340 няма 5V pin → трябва external power bank

### **Стъпка 2: Свържи захранването**

**Вариант A: Ако CH340 има 5V pin**
- Директно свържи VCC на PMS5003 към 5V на CH340
- ✅ Най-простото решение

**Вариант B: External power**
- Свържи GND от power bank → GND на PMS5003
- Свържи 5V от power bank → VCC на PMS5003
- ⚠️ Свържи и GND от power bank към GND на CH340 (общ ground!)

### **Стъпка 3: Свържи към телефона**
1. CH340 Micro USB → OTG адаптер
2. OTG адаптер USB Type-C → Телефон
3. Телефонът ще открие USB устройство

---

## 📱 МОБИЛНО ПРИЛОЖЕНИЕ (React Native)

Трябва да използваш **React Native USB Serial** библиотека:

### **Инсталиране:**
```bash
npm install react-native-usb-serialport-for-android
```

### **Код за четене от сензора:**

```javascript
import { RNSerialport } from 'react-native-usb-serialport-for-android';

// Проверка дали устройството е свързано
const checkDevice = async () => {
  const devices = await RNSerialport.getDeviceList();
  if (devices.length > 0) {
    console.log('USB устройство намерено:', devices[0]);
    return devices[0];
  }
  return null;
};

// Отваряне на USB връзка
const connectUSB = async () => {
  const device = await checkDevice();
  if (device) {
    await RNSerialport.connectDevice(device.name, 9600); // 9600 baud rate
    console.log('Свързан с PMS5003!');
    
    // Начало на четене
    RNSerialport.setDataReceivedListener((data) => {
      const buffer = new Uint8Array(data.payload);
      parsePMSData(buffer);
    });
  }
};

// Парсиране на PMS5003 данни
const parsePMSData = (buffer) => {
  // PMS5003 протокол: 32 байта, започва с 0x42 0x4d
  if (buffer.length >= 32 && buffer[0] === 0x42 && buffer[1] === 0x4d) {
    const pm25 = (buffer[12] << 8) | buffer[13]; // PM2.5
    const pm10 = (buffer[10] << 8) | buffer[11]; // PM10
    
    console.log('PM2.5:', pm25, 'μg/m³');
    console.log('PM10:', pm10, 'μg/m³');
    
    // Изчисляване на AQI
    const aqi = calculateAQI(pm25);
    
    // Обновяване на UI
    updateUI({ pm25, pm10, aqi });
  }
};

// Изчисляване на AQI (US EPA формула)
const calculateAQI = (pm25) => {
  if (pm25 <= 12.0) return Math.round((pm25 / 12.0) * 50);
  if (pm25 <= 35.4) return Math.round(((pm25 - 12.1) / (35.4 - 12.1)) * (100 - 51) + 51);
  if (pm25 <= 55.4) return Math.round(((pm25 - 35.5) / (55.4 - 35.5)) * (150 - 101) + 101);
  if (pm25 <= 150.4) return Math.round(((pm25 - 55.5) / (150.4 - 55.5)) * (200 - 151) + 151);
  if (pm25 <= 250.4) return Math.round(((pm25 - 150.5) / (250.4 - 150.5)) * (300 - 201) + 201);
  return Math.round(((pm25 - 250.5) / (500 - 250.5)) * (500 - 301) + 301);
};
```

---

## ⚙️ НАСТРОЙКА НА ANDROID

### **Permissions в AndroidManifest.xml:**
```xml
<uses-feature android:name="android.hardware.usb.host" />
<uses-permission android:name="android.permission.USB_PERMISSION" />
```

### **Проверка дали телефонът поддържа OTG:**
Много лесно - свържи USB мишка или клавиатура през OTG адаптер. Ако работи → телефонът поддържа OTG!

---

## 🎨 КАКВО ПОЛУЧАВАШ

С това решение:
- ✅ **PM2.5** - най-важният параметър за здравето
- ✅ **PM10** - прахови частици
- ✅ **AQI** изчисление
- ❌ CO2, VOC, температура (само с допълнителни сензори)

---

## 🔋 ЗАХРАНВАНЕ

**Проблем:** PMS5003 трябва ~100mA при 5V. Не всички телефони дават толкова ток през USB.

**Решения:**

### **Вариант 1: Y-кабел**
```
Power Bank (5V) ──┐
                  ├──→ PMS5003 VCC
Телефон (Data) ───┘
```
- Power bank захранва сензора
- Телефонът само чете данни

### **Вариант 2: Passive hub**
- USB hub с external power
- Телефонът се свързва към hub
- Hub захранва сензора

### **Вариант 3: Използвай телефона като power**
- Някои телефони (flagship модели) дават 500mA+ през USB
- Опитай директно - може да работи

---

## 📊 СРАВНЕНИЕ НА РЕШЕНИЯТА

| Характеристика | USB Direct (това) | ESP32 Bluetooth | Готово устройство |
|----------------|-------------------|-----------------|-------------------|
| Цена | 20-30 лв | 70-90 лв | 150-300 лв |
| Сложност | Ниска | Средна | Никаква |
| Кабел | Да (USB-C) | Не (безжично) | Не (WiFi) |
| Параметри | PM2.5, PM10 | Всичко | Всичко |
| Battery drain | Среден | Нисък | Няма |
| Обхват | 0.5м (кабел) | 10-20м | Безкраен (WiFi) |

---

## 💡 ПРЕПОРЪКА

**За начинаещи:** Това USB решение е **идеално**!
- Минимален хардуер
- Евтино (~25 лв)
- Не трябва програмиране на микроконтролери
- Директно четене в React Native

**Стъпки:**
1. Купи: PMS5003 + CH340 + OTG адаптер (25-30 лв общо)
2. Свържи според схемата
3. Използвай моя React Native код
4. Готово! 🎉

---

## ❓ ЧЕСТО ЗАДАВАНИ ВЪПРОСИ

**Q: Може ли да работи без кабел?**
A: Ако искаш безжично, трябва ESP32 или малък BLE модул (~20 лв).

**Q: Защо не CO2 и VOC?**
A: За да са евтино. Можеш да добавиш CCS811 сензор (+10 лв) към CH340.

**Q: iOS работи ли?**
A: NE. iOS не поддържа USB OTG за трети страни хардуер. Само Bluetooth или WiFi.

**Q: Може ли да използвам стар телефон?**
A: Да! Отличен начин да рециклираш стар Android телефон като въздушна станция.

---

## 🎯 ЗАКЛЮЧЕНИЕ

Това е **най-евтиното** DIY решение:
- 💰 **20-30 лв** (вместо 150-300 лв за готово)
- 🔌 **Само сензор + адаптер** (без ESP32)
- 📱 **Директно към телефона** (USB Type-C)
- ⚡ **Лесно сглобяване** (5 минути)

**Готов да започнеш?** 🚀
