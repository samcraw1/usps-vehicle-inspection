import React from 'react';
import { View, StyleSheet, SafeAreaView, Alert } from 'react-native';
import ScannerHeader from '../components/ScannerHeader';
import ScannerButton from '../components/ScannerButton';
import ScannerNav from '../components/ScannerNav';

const MenuScreen = ({ navigation }) => {
  const handleViewLastReport = () => {
    Alert.alert('No Report', 'No previous inspection report available.');
  };

  const handleHelp = () => {
    Alert.alert(
      'Help',
      'USPS Vehicle Inspection\n\n' +
        '1. Start Inspection - Capture vehicle photo for AI analysis\n' +
        '2. View Last Report - See previous inspection results\n' +
        '3. Help - This screen\n\n' +
        'Use ESC to go back, ENTER to confirm selections.'
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScannerHeader title="Vehicle Inspection" />
      <View style={styles.content}>
        <ScannerButton
          shortcut="1"
          label="Start Inspection"
          onPress={() => navigation.navigate('Capture')}
        />
        <ScannerButton
          shortcut="2"
          label="View Last Report"
          onPress={handleViewLastReport}
        />
        <ScannerButton
          shortcut="3"
          label="Help"
          onPress={handleHelp}
        />
      </View>
      <ScannerNav
        onEsc={() => {}}
        onEnter={() => navigation.navigate('Capture')}
        enterLabel="ENTER"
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
  },
});

export default MenuScreen;
