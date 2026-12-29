# AirQuality-Monitoring

Мониторинг на качеството на въздуха – колекция от компоненти за мобилно приложение и DIY хардуер.

## Съдържание

- `air-quality-monitor.jsx` – React компонент с графики (Recharts) за AQI, PM2.5, PM10, CO2, VOC, влажност и температура (демо данни; готов за свързване към реален сензор).
- `air sensor quality/AirQualityMonitorUSB.js` – React Native версия с директна USB OTG връзка към сензора.
- `app for clean air/esp32-air-monitor.ino` – ESP32 скетч за хардуерния сензор.
- Ръководства и схеми: `USB-DIRECT-SOLUTION.md`, `FINAL-COMPARISON-GUIDE.md`, `DIY-AIR-MONITOR-GUIDE.md`, `usb-wiring-simple.html`, `wiring-diagram.html`.

## Технологии

React, React Native, Recharts, ESP32 (Arduino)
