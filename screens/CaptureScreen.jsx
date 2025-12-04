import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import ScannerHeader from '../components/ScannerHeader';
import ScannerNav from '../components/ScannerNav';

const CaptureScreen = ({ navigation }) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [isCapturing, setIsCapturing] = useState(false);
  const cameraRef = useRef(null);

  const handleCapture = async () => {
    if (cameraRef.current && !isCapturing) {
      setIsCapturing(true);
      try {
        const photo = await cameraRef.current.takePictureAsync({
          base64: true,
          quality: 0.7,
        });
        navigation.navigate('Analyzing', { imageBase64: photo.base64 });
      } catch (error) {
        console.error('Error capturing photo:', error);
        // Navigate anyway with null to trigger fallback
        navigation.navigate('Analyzing', { imageBase64: null });
      } finally {
        setIsCapturing(false);
      }
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <ScannerHeader title="Capture Vehicle Photo" />
        <View style={styles.content}>
          <Text style={styles.message}>Loading camera...</Text>
        </View>
        <ScannerNav onEsc={() => navigation.goBack()} showEnter={false} />
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <ScannerHeader title="Capture Vehicle Photo" />
        <View style={styles.content}>
          <Text style={styles.message}>Camera permission required</Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
        <ScannerNav onEsc={() => navigation.goBack()} showEnter={false} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScannerHeader title="Capture Vehicle Photo" />
      <View style={styles.content}>
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
          />
        </View>
        <Text style={styles.instruction}>Position vehicle in frame</Text>
      </View>
      <ScannerNav
        onEsc={() => navigation.goBack()}
        onEnter={handleCapture}
        enterLabel={isCapturing ? 'CAPTURING...' : 'CAPTURE'}
      />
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
    padding: 20,
  },
  cameraContainer: {
    width: '100%',
    aspectRatio: 4 / 3,
    overflow: 'hidden',
    borderRadius: 3,
    borderWidth: 2,
    borderColor: '#0066cc',
  },
  camera: {
    flex: 1,
  },
  instruction: {
    color: '#ffffff',
    fontSize: 16,
    marginTop: 20,
  },
  message: {
    color: '#ffffff',
    fontSize: 16,
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: '#0066cc',
    padding: 15,
    borderRadius: 3,
    marginTop: 20,
  },
  permissionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default CaptureScreen;
