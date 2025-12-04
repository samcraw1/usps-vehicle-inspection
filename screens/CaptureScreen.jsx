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
        navigation.navigate('Analyzing', { imageBase64: null });
      } finally {
        setIsCapturing(false);
      }
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <ScannerHeader title="Vehicle Capture" />
        <View style={styles.content}>
          <Text style={styles.message}>LOADING CAMERA...</Text>
        </View>
        <ScannerNav onEsc={() => navigation.goBack()} showEnter={false} />
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <ScannerHeader title="Vehicle Capture" />
        <View style={styles.content}>
          <Text style={styles.message}>CAMERA PERMISSION REQUIRED</Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>GRANT ACCESS</Text>
          </TouchableOpacity>
        </View>
        <ScannerNav onEsc={() => navigation.goBack()} showEnter={false} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScannerHeader title="Vehicle Capture" />
      <View style={styles.content}>
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
          />
        </View>
        <View style={styles.instructionBox}>
          <Text style={styles.instruction}>POSITION VEHICLE IN FRAME</Text>
          <Text style={styles.subInstruction}>PRESS ENTER TO CAPTURE</Text>
        </View>
      </View>
      <ScannerNav
        onEsc={() => navigation.goBack()}
        onEnter={handleCapture}
        enterLabel={isCapturing ? 'WAIT...' : 'CAPTURE'}
      />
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
    padding: 0,
  },
  cameraContainer: {
    flex: 1,
    margin: 10,
    borderWidth: 2,
    borderColor: '#003a70',
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  instructionBox: {
    backgroundColor: '#003a70',
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginHorizontal: 10,
    marginBottom: 10,
  },
  instruction: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  subInstruction: {
    color: '#ffc000',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginTop: 2,
  },
  message: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    textAlign: 'center',
    marginTop: 50,
  },
  permissionButton: {
    backgroundColor: '#ffc000',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 20,
    alignSelf: 'center',
  },
  permissionButtonText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
});

export default CaptureScreen;
