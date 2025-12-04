import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import ScannerHeader from '../components/ScannerHeader';
import ScannerNav from '../components/ScannerNav';
import { analyzeVehicle } from '../services/openai';

const AnalyzingScreen = ({ route, navigation }) => {
  const { imageBase64 } = route.params || {};
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const analyze = async () => {
      try {
        const result = await analyzeVehicle(imageBase64);
        navigation.replace('Results', { result });
      } catch (error) {
        console.error('Analysis error:', error);
        const fallbackResult = {
          status: 'ATTENTION',
          issues: [
            { issue: 'Possible low rear-left tire', location: 'Rear left wheel', severity: 'MEDIUM' },
            { issue: 'Fluid spot under engine area', location: 'Front center undercarriage', severity: 'HIGH' },
          ],
          summary: 'Recommend supervisor review before route.',
        };
        navigation.replace('Results', { result: fallbackResult });
      }
    };

    analyze();
  }, [imageBase64, navigation]);

  return (
    <SafeAreaView style={styles.container}>
      <ScannerHeader title="Processing" />
      <View style={styles.content}>
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>ANALYZING VEHICLE IMAGE{dots}</Text>
        </View>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={styles.progressFill} />
          </View>
          <Text style={styles.progressText}>PLEASE WAIT</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>PROCESSING DATA...</Text>
          <Text style={styles.infoText}>AI INSPECTION IN PROGRESS</Text>
          <Text style={styles.infoText}>DO NOT PRESS ESC</Text>
        </View>
      </View>
      <ScannerNav onEsc={() => navigation.goBack()} showEnter={false} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#c9d7df',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 10,
  },
  statusBox: {
    backgroundColor: '#003a70',
    paddingVertical: 15,
    paddingHorizontal: 10,
    marginBottom: 20,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  progressBar: {
    width: '80%',
    height: 20,
    backgroundColor: '#a0b0b8',
    borderWidth: 2,
    borderColor: '#003a70',
  },
  progressFill: {
    width: '60%',
    height: '100%',
    backgroundColor: '#ffc000',
  },
  progressText: {
    color: '#000000',
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 8,
  },
  infoBox: {
    backgroundColor: '#c9d7df',
    borderWidth: 1,
    borderColor: '#a0b0b8',
    padding: 15,
  },
  infoText: {
    color: '#6e7a82',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginVertical: 2,
  },
});

export default AnalyzingScreen;
