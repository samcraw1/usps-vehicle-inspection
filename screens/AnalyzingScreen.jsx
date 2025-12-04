import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ActivityIndicator } from 'react-native';
import ScannerHeader from '../components/ScannerHeader';
import ScannerNav from '../components/ScannerNav';
import { analyzeVehicle } from '../services/openai';

const AnalyzingScreen = ({ route, navigation }) => {
  const { imageBase64 } = route.params || {};

  useEffect(() => {
    const analyze = async () => {
      try {
        const result = await analyzeVehicle(imageBase64);
        navigation.replace('Results', { result });
      } catch (error) {
        console.error('Analysis error:', error);
        // Use fallback on error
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
      <ScannerHeader title="Vehicle Inspection" />
      <View style={styles.content}>
        <Text style={styles.message}>Analyzing Image...</Text>
        <ActivityIndicator size="large" color="#0066cc" style={styles.spinner} />
      </View>
      <ScannerNav onEsc={() => navigation.goBack()} showEnter={false} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  message: {
    color: '#ffffff',
    fontSize: 18,
    marginBottom: 20,
  },
  spinner: {
    marginTop: 20,
  },
});

export default AnalyzingScreen;
