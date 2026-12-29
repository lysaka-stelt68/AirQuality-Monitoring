import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar } from 'recharts';

export default function AirQualityMonitor() {
  const [currentData, setCurrentData] = useState({
    aqi: 0,
    pm25: 0,
    pm10: 0,
    co2: 0,
    voc: 0,
    humidity: 0,
    temperature: 0
  });

  const [historicalData, setHistoricalData] = useState([]);
  const [isConnected, setIsConnected] = useState(false);

  // Симулация на данни (когато се свърже реален сензор, тази част ще се замени с Bluetooth API)
  useEffect(() => {
    const interval = setInterval(() => {
      const newData = {
        time: new Date().toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' }),
        aqi: Math.floor(Math.random() * 150) + 20,
        pm25: Math.floor(Math.random() * 50) + 5,
        pm10: Math.floor(Math.random() * 80) + 10,
        co2: Math.floor(Math.random() * 800) + 400,
        voc: Math.floor(Math.random() * 300) + 50,
        humidity: Math.floor(Math.random() * 30) + 40,
        temperature: Math.floor(Math.random() * 10) + 18
      };
      
      setCurrentData(newData);
      setHistoricalData(prev => [...prev.slice(-19), newData]);
      setIsConnected(true);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const getAQILevel = (aqi) => {
    if (aqi <= 50) return { level: 'Отличен', color: '#00e400', description: 'Качеството на въздуха е отлично' };
    if (aqi <= 100) return { level: 'Добър', color: '#ffff00', description: 'Качеството на въздуха е приемливо' };
    if (aqi <= 150) return { level: 'Умерен', color: '#ff7e00', description: 'Може да засегне чувствителни хора' };
    if (aqi <= 200) return { level: 'Нездравословен', color: '#ff0000', description: 'Може да засегне всички' };
    if (aqi <= 300) return { level: 'Много нездравословен', color: '#8f3f97', description: 'Сериозни здравни рискове' };
    return { level: 'Опасен', color: '#7e0023', description: 'Екстремно опасен за здравето' };
  };

  const aqiInfo = getAQILevel(currentData.aqi);

  const radialData = [{
    name: 'AQI',
    value: currentData.aqi,
    fill: aqiInfo.color
  }];

  const connectSensor = () => {
    if ('bluetooth' in navigator) {
      alert('За да се свържете с Bluetooth сензор:\n1. Включете сензора\n2. Уверете се че Bluetooth е активен\n3. Натиснете "Търсене на устройства"');
    } else {
      alert('Вашият браузър не поддържа Web Bluetooth API. Използвайте Chrome на Android или iOS.');
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      {/* Header */}
      <div style={{ 
        background: 'rgba(255,255,255,0.95)', 
        borderRadius: '20px', 
        padding: '20px',
        marginBottom: '20px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ margin: 0, fontSize: '24px', color: '#2d3748' }}>
            🌍 Монитор на въздуха
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: isConnected ? '#00e400' : '#ff0000',
              animation: isConnected ? 'pulse 2s infinite' : 'none'
            }}></div>
            <span style={{ fontSize: '14px', color: '#718096' }}>
              {isConnected ? 'Свързан' : 'Несвързан'}
            </span>
          </div>
        </div>
      </div>

      {/* AQI Main Display */}
      <div style={{ 
        background: 'rgba(255,255,255,0.95)', 
        borderRadius: '20px', 
        padding: '30px',
        marginBottom: '20px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
        textAlign: 'center'
      }}>
        <h2 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#4a5568' }}>
          Индекс на качество на въздуха (AQI)
        </h2>
        
        <ResponsiveContainer width="100%" height={200}>
          <RadialBarChart 
            cx="50%" 
            cy="50%" 
            innerRadius="60%" 
            outerRadius="90%" 
            data={radialData}
            startAngle={180}
            endAngle={0}
          >
            <RadialBar
              minAngle={15}
              background
              clockWise
              dataKey="value"
              cornerRadius={10}
            />
            <text 
              x="50%" 
              y="50%" 
              textAnchor="middle" 
              dominantBaseline="middle"
              style={{ fontSize: '48px', fontWeight: 'bold', fill: aqiInfo.color }}
            >
              {currentData.aqi}
            </text>
          </RadialBarChart>
        </ResponsiveContainer>

        <div style={{ 
          marginTop: '20px',
          padding: '15px',
          background: aqiInfo.color,
          borderRadius: '15px',
          color: currentData.aqi > 150 ? 'white' : '#2d3748'
        }}>
          <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '5px' }}>
            {aqiInfo.level}
          </div>
          <div style={{ fontSize: '14px' }}>
            {aqiInfo.description}
          </div>
        </div>

        {/* AQI Scale */}
        <div style={{ marginTop: '20px' }}>
          <div style={{ fontSize: '12px', color: '#718096', marginBottom: '10px' }}>
            Скала на AQI
          </div>
          <div style={{ display: 'flex', gap: '2px', borderRadius: '10px', overflow: 'hidden' }}>
            {[
              { range: '0-50', color: '#00e400', label: 'Отличен' },
              { range: '51-100', color: '#ffff00', label: 'Добър' },
              { range: '101-150', color: '#ff7e00', label: 'Умерен' },
              { range: '151-200', color: '#ff0000', label: 'Нездравословен' },
              { range: '201-300', color: '#8f3f97', label: 'Много нездравословен' },
              { range: '300+', color: '#7e0023', label: 'Опасен' }
            ].map((item, idx) => (
              <div key={idx} style={{ 
                flex: 1, 
                background: item.color, 
                padding: '8px 4px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '10px', fontWeight: 'bold', color: idx > 2 ? 'white' : '#2d3748' }}>
                  {item.range}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Current Parameters */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(2, 1fr)', 
        gap: '15px',
        marginBottom: '20px'
      }}>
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
          },
          { 
            label: 'CO₂', 
            value: currentData.co2, 
            unit: 'ppm',
            icon: '⚗️',
            normal: '< 1000',
            color: currentData.co2 > 1000 ? '#ff7e00' : '#00e400'
          },
          { 
            label: 'VOC', 
            value: currentData.voc, 
            unit: 'ppb',
            icon: '🧪',
            normal: '< 220',
            color: currentData.voc > 220 ? '#ff7e00' : '#00e400'
          },
          { 
            label: 'Влажност', 
            value: currentData.humidity, 
            unit: '%',
            icon: '💧',
            normal: '40-60%',
            color: (currentData.humidity >= 40 && currentData.humidity <= 60) ? '#00e400' : '#ff7e00'
          },
          { 
            label: 'Температура', 
            value: currentData.temperature, 
            unit: '°C',
            icon: '🌡️',
            normal: '18-24°C',
            color: (currentData.temperature >= 18 && currentData.temperature <= 24) ? '#00e400' : '#ff7e00'
          }
        ].map((param, idx) => (
          <div key={idx} style={{ 
            background: 'rgba(255,255,255,0.95)', 
            borderRadius: '15px', 
            padding: '20px',
            boxShadow: '0 5px 15px rgba(0,0,0,0.1)'
          }}>
            <div style={{ fontSize: '30px', marginBottom: '5px' }}>{param.icon}</div>
            <div style={{ fontSize: '12px', color: '#718096', marginBottom: '5px' }}>
              {param.label}
            </div>
            <div style={{ 
              fontSize: '28px', 
              fontWeight: 'bold', 
              color: param.color,
              marginBottom: '5px'
            }}>
              {param.value} <span style={{ fontSize: '14px' }}>{param.unit}</span>
            </div>
            <div style={{ fontSize: '11px', color: '#a0aec0' }}>
              Норма: {param.normal}
            </div>
          </div>
        ))}
      </div>

      {/* Historical Chart */}
      {historicalData.length > 0 && (
        <div style={{ 
          background: 'rgba(255,255,255,0.95)', 
          borderRadius: '20px', 
          padding: '20px',
          marginBottom: '20px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', color: '#4a5568' }}>
            📊 История на показанията
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={historicalData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="time" 
                stroke="#718096"
                style={{ fontSize: '12px' }}
              />
              <YAxis stroke="#718096" style={{ fontSize: '12px' }} />
              <Tooltip 
                contentStyle={{ 
                  background: 'rgba(255,255,255,0.95)', 
                  border: 'none',
                  borderRadius: '10px',
                  boxShadow: '0 5px 15px rgba(0,0,0,0.2)'
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="aqi" 
                stroke="#667eea" 
                strokeWidth={3}
                name="AQI"
                dot={false}
              />
              <Line 
                type="monotone" 
                dataKey="pm25" 
                stroke="#ff7e00" 
                strokeWidth={2}
                name="PM2.5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Connection Button */}
      <button
        onClick={connectSensor}
        style={{
          width: '100%',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          border: 'none',
          borderRadius: '15px',
          padding: '18px',
          fontSize: '16px',
          fontWeight: 'bold',
          cursor: 'pointer',
          boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
          transition: 'transform 0.2s'
        }}
        onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.98)'}
        onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
      >
        📡 Свържи се със сензор
      </button>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
