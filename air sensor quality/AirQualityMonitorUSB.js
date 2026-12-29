// AIR QUALITY MONITOR - React Native App
// USB OTG Direct Connection Version
// 
// Installation:
// npm install react-native-usb-serialport-for-android
// npm install @react-native-async-storage/async-storage

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
  StatusBar,
  ActivityIndicator
} from 'react-native';
import { RNSerialport } from 'react-native-usb-serialport-for-android';
import { LineChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

export default function AirQualityMonitor() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [currentData, setCurrentData] = useState({
    aqi: 0,
    pm25: 0,
    pm10: 0,
    timestamp: new Date().toLocaleTimeString('bg-BG')
  });
  const [historicalData, setHistoricalData] = useState([]);
  const [deviceInfo, setDeviceInfo] = useState(null);

  // Инициализация при стартиране
  useEffect(() => {
    checkUSBDevices();
    
    return () => {
      if (isConnected) {
        disconnectUSB();
      }
    };
  }, []);

  // Проверка за USB устройства
  const checkUSBDevices = async () => {
    try {
      const devices = await RNSerialport.getDeviceList();
      console.log('USB Devices:', devices);
      
      if (devices && devices.length > 0) {
        setDeviceInfo(devices[0]);
        Alert.alert(
          'USB устройство намерено!',
          `${devices[0].name}\nИскаш ли да се свържеш?`,
          [
            { text: 'Не', style: 'cancel' },
            { text: 'Да', onPress: connectUSB }
          ]
        );
      } else {
        Alert.alert(
          'Няма USB устройства',
          'Свържи PMS5003 сензора през USB OTG адаптер'
        );
      }
    } catch (error) {
      console.error('Грешка при проверка на USB:', error);
    }
  };

  // Свързване към USB устройство
  const connectUSB = async () => {
    if (!deviceInfo) {
      await checkUSBDevices();
      return;
    }

    setIsConnecting(true);

    try {
      // Отваряне на USB serial порт (9600 baud за PMS5003)
      await RNSerialport.connectDevice(deviceInfo.name, 9600);
      setIsConnected(true);
      setIsConnecting(false);

      // Слушател за данни
      RNSerialport.setDataReceivedListener((event) => {
        if (event && event.payload) {
          const buffer = new Uint8Array(event.payload);
          parsePMSData(buffer);
        }
      });

      Alert.alert('Успех!', 'Свързан с PMS5003 сензор ✅');
    } catch (error) {
      console.error('Грешка при свързване:', error);
      setIsConnected(false);
      setIsConnecting(false);
      Alert.alert('Грешка', 'Не може да се свърже със сензора');
    }
  };

  // Прекъсване на връзката
  const disconnectUSB = async () => {
    try {
      await RNSerialport.disconnect();
      setIsConnected(false);
      Alert.alert('Изключен', 'Връзката е прекъсната');
    } catch (error) {
      console.error('Грешка при изключване:', error);
    }
  };

  // Парсиране на PMS5003 данни
  const parsePMSData = (buffer) => {
    // PMS5003 протокол: 32 байта, започва с 0x42 0x4d (header)
    if (buffer.length < 32) return;
    
    // Намиране на header (може да има partial data)
    let headerIndex = -1;
    for (let i = 0; i < buffer.length - 1; i++) {
      if (buffer[i] === 0x42 && buffer[i + 1] === 0x4d) {
        headerIndex = i;
        break;
      }
    }

    if (headerIndex === -1 || headerIndex + 32 > buffer.length) return;

    const data = buffer.slice(headerIndex, headerIndex + 32);

    // Проверка на checksum
    let checksum = 0;
    for (let i = 0; i < 30; i++) {
      checksum += data[i];
    }
    const receivedChecksum = (data[30] << 8) | data[31];
    
    if (checksum !== receivedChecksum) {
      console.log('Checksum грешка');
      return;
    }

    // Извличане на данни
    const pm10_env = (data[10] << 8) | data[11];
    const pm25_env = (data[12] << 8) | data[13];
    const pm100_env = (data[14] << 8) | data[15];

    // Изчисляване на AQI
    const aqi = calculateAQI(pm25_env);

    // Обновяване на състоянието
    const newData = {
      aqi: aqi,
      pm25: pm25_env,
      pm10: pm10_env,
      timestamp: new Date().toLocaleTimeString('bg-BG', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit'
      })
    };

    setCurrentData(newData);

    // Добавяне към история (последните 20 записа)
    setHistoricalData(prev => {
      const updated = [...prev, newData];
      return updated.slice(-20);
    });

    console.log('PM2.5:', pm25_env, 'PM10:', pm10_env, 'AQI:', aqi);
  };

  // Изчисляване на AQI (US EPA формула)
  const calculateAQI = (pm25) => {
    if (pm25 <= 12.0) {
      return Math.round((pm25 / 12.0) * 50);
    } else if (pm25 <= 35.4) {
      return Math.round(((pm25 - 12.1) / (35.4 - 12.1)) * (100 - 51) + 51);
    } else if (pm25 <= 55.4) {
      return Math.round(((pm25 - 35.5) / (55.4 - 35.5)) * (150 - 101) + 101);
    } else if (pm25 <= 150.4) {
      return Math.round(((pm25 - 55.5) / (150.4 - 55.5)) * (200 - 151) + 151);
    } else if (pm25 <= 250.4) {
      return Math.round(((pm25 - 150.5) / (250.4 - 150.5)) * (300 - 201) + 201);
    } else {
      return Math.round(((pm25 - 250.5) / (500 - 250.5)) * (500 - 301) + 301);
    }
  };

  // Определяне на AQI категория
  const getAQICategory = (aqi) => {
    if (aqi <= 50) {
      return { 
        level: 'Отличен', 
        color: '#00e400', 
        emoji: '😊',
        description: 'Качеството на въздуха е отлично' 
      };
    } else if (aqi <= 100) {
      return { 
        level: 'Добър', 
        color: '#ffff00', 
        emoji: '🙂',
        description: 'Качеството на въздуха е приемливо' 
      };
    } else if (aqi <= 150) {
      return { 
        level: 'Умерен', 
        color: '#ff7e00', 
        emoji: '😐',
        description: 'Може да засегне чувствителни хора' 
      };
    } else if (aqi <= 200) {
      return { 
        level: 'Нездравословен', 
        color: '#ff0000', 
        emoji: '😷',
        description: 'Може да засегне всички' 
      };
    } else if (aqi <= 300) {
      return { 
        level: 'Много нездравословен', 
        color: '#8f3f97', 
        emoji: '🤢',
        description: 'Сериозни здравни рискове' 
      };
    } else {
      return { 
        level: 'Опасен', 
        color: '#7e0023', 
        emoji: '☠️',
        description: 'Екстремно опасен за здравето' 
      };
    }
  };

  const aqiCategory = getAQICategory(currentData.aqi);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🌍 Монитор на въздуха</Text>
          <View style={styles.connectionStatus}>
            <View style={[
              styles.statusDot, 
              { backgroundColor: isConnected ? '#00e400' : '#ff0000' }
            ]} />
            <Text style={styles.statusText}>
              {isConnected ? 'Свързан' : 'Несвързан'}
            </Text>
          </View>
        </View>

        {/* AQI Display */}
        <View style={styles.aqiCard}>
          <Text style={styles.aqiLabel}>Индекс на качество на въздуха (AQI)</Text>
          
          <View style={styles.aqiCircle}>
            <Text style={[styles.aqiValue, { color: aqiCategory.color }]}>
              {currentData.aqi}
            </Text>
            <Text style={styles.aqiEmoji}>{aqiCategory.emoji}</Text>
          </View>

          <View style={[styles.aqiCategory, { backgroundColor: aqiCategory.color }]}>
            <Text style={[
              styles.aqiCategoryText,
              { color: currentData.aqi > 150 ? 'white' : '#2d3748' }
            ]}>
              {aqiCategory.level}
            </Text>
            <Text style={[
              styles.aqiDescription,
              { color: currentData.aqi > 150 ? 'white' : '#2d3748' }
            ]}>
              {aqiCategory.description}
            </Text>
          </View>

          {/* AQI Scale */}
          <View style={styles.aqiScale}>
            <Text style={styles.scaleLabel}>Скала на AQI</Text>
            <View style={styles.scaleBar}>
              {[
                { range: '0-50', color: '#00e400' },
                { range: '51-100', color: '#ffff00' },
                { range: '101-150', color: '#ff7e00' },
                { range: '151-200', color: '#ff0000' },
                { range: '201-300', color: '#8f3f97' },
                { range: '300+', color: '#7e0023' }
              ].map((item, index) => (
                <View 
                  key={index} 
                  style={[styles.scaleSegment, { backgroundColor: item.color }]}
                >
                  <Text style={[
                    styles.scaleText,
                    { color: index > 2 ? 'white' : '#2d3748' }
                  ]}>
                    {item.range}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Current Parameters */}
        <View style={styles.parametersGrid}>
          {[
            { 
              label: 'PM2.5', 
              value: currentData.pm25, 
              unit: 'μg/m³',
              icon: '💨',
              normal: '< 25',
              color: currentData.pm25 > 25 ? '#ff7e00' : '#00e400'
            },
            { 
              label: 'PM10', 
              value: currentData.pm10, 
              unit: 'μg/m³',
              icon: '🌫️',
              normal: '< 50',
              color: currentData.pm10 > 50 ? '#ff7e00' : '#00e400'
            }
          ].map((param, index) => (
            <View key={index} style={styles.paramCard}>
              <Text style={styles.paramIcon}>{param.icon}</Text>
              <Text style={styles.paramLabel}>{param.label}</Text>
              <Text style={[styles.paramValue, { color: param.color }]}>
                {param.value} <Text style={styles.paramUnit}>{param.unit}</Text>
              </Text>
              <Text style={styles.paramNormal}>Норма: {param.normal}</Text>
            </View>
          ))}
        </View>

        {/* Historical Chart */}
        {historicalData.length > 1 && (
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>📊 История на показанията</Text>
            <LineChart
              data={{
                labels: historicalData.map((_, i) => 
                  i % 4 === 0 ? historicalData[i].timestamp.split(':').slice(0, 2).join(':') : ''
                ),
                datasets: [
                  {
                    data: historicalData.map(d => d.aqi),
                    color: () => '#667eea',
                    strokeWidth: 3
                  },
                  {
                    data: historicalData.map(d => d.pm25),
                    color: () => '#ff7e00',
                    strokeWidth: 2
                  }
                ],
                legend: ['AQI', 'PM2.5']
              }}
              width={width - 60}
              height={220}
              chartConfig={{
                backgroundColor: '#ffffff',
                backgroundGradientFrom: '#f7fafc',
                backgroundGradientTo: '#f7fafc',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(102, 126, 234, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(74, 85, 104, ${opacity})`,
                style: {
                  borderRadius: 16
                },
                propsForDots: {
                  r: '0'
                }
              }}
              bezier
              style={styles.chart}
            />
          </View>
        )}

        {/* Connection Button */}
        <TouchableOpacity
          style={[
            styles.connectButton,
            isConnected && styles.disconnectButton
          ]}
          onPress={isConnected ? disconnectUSB : connectUSB}
          disabled={isConnecting}
        >
          {isConnecting ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.connectButtonText}>
              {isConnected ? '🔌 Изключи се' : '📡 Свържи се със сензор'}
            </Text>
          )}
        </TouchableOpacity>

        {/* Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>ℹ️ Информация</Text>
          <Text style={styles.infoText}>
            {isConnected 
              ? `Четене от USB устройство: ${deviceInfo?.name || 'Unknown'}\nПоследна актуализация: ${currentData.timestamp}`
              : 'Свържи PMS5003 сензор през USB Type-C OTG адаптер.\n\nУверете се че телефонът поддържа USB OTG.'
            }
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#667eea'
  },
  scrollView: {
    flex: 1
  },
  header: {
    padding: 20,
    paddingTop: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white'
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6
  },
  statusText: {
    color: 'white',
    fontSize: 14
  },
  aqiCard: {
    backgroundColor: 'white',
    margin: 20,
    marginTop: 10,
    borderRadius: 20,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84
  },
  aqiLabel: {
    fontSize: 16,
    color: '#4a5568',
    textAlign: 'center',
    marginBottom: 20
  },
  aqiCircle: {
    alignItems: 'center',
    marginBottom: 20
  },
  aqiValue: {
    fontSize: 72,
    fontWeight: 'bold'
  },
  aqiEmoji: {
    fontSize: 48,
    marginTop: 10
  },
  aqiCategory: {
    padding: 15,
    borderRadius: 15,
    marginBottom: 20
  },
  aqiCategoryText: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5
  },
  aqiDescription: {
    fontSize: 14,
    textAlign: 'center'
  },
  aqiScale: {
    marginTop: 10
  },
  scaleLabel: {
    fontSize: 12,
    color: '#718096',
    marginBottom: 10,
    textAlign: 'center'
  },
  scaleBar: {
    flexDirection: 'row',
    borderRadius: 10,
    overflow: 'hidden'
  },
  scaleSegment: {
    flex: 1,
    padding: 8,
    alignItems: 'center'
  },
  scaleText: {
    fontSize: 9,
    fontWeight: 'bold'
  },
  parametersGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 15
  },
  paramCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41
  },
  paramIcon: {
    fontSize: 30,
    marginBottom: 5
  },
  paramLabel: {
    fontSize: 12,
    color: '#718096',
    marginBottom: 5
  },
  paramValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5
  },
  paramUnit: {
    fontSize: 14
  },
  paramNormal: {
    fontSize: 11,
    color: '#a0aec0'
  },
  chartCard: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 20,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84
  },
  chartTitle: {
    fontSize: 18,
    color: '#4a5568',
    marginBottom: 15,
    fontWeight: '600'
  },
  chart: {
    borderRadius: 16
  },
  connectButton: {
    backgroundColor: '#667eea',
    marginHorizontal: 20,
    borderRadius: 15,
    padding: 18,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84
  },
  disconnectButton: {
    backgroundColor: '#fc8181'
  },
  connectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold'
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    margin: 20,
    borderRadius: 15,
    padding: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#667eea'
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2d3748',
    marginBottom: 8
  },
  infoText: {
    fontSize: 12,
    color: '#4a5568',
    lineHeight: 18
  }
});
