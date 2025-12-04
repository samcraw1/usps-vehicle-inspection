import React, { useState } from 'react';
import { View, StyleSheet, SafeAreaView, ScrollView, Alert } from 'react-native';
import ScannerHeader from '../components/ScannerHeader';
import ScannerButton from '../components/ScannerButton';
import ScannerNav from '../components/ScannerNav';

const MENU_ITEMS = [
  { shortcut: '1', label: 'Vehicle Inspection', action: 'inspect' },
  { shortcut: '2', label: 'View Last Report', action: 'report' },
  { shortcut: 'S', label: 'Scan Barcode', action: 'scan', disabled: true },
  { shortcut: 'T', label: 'Time Clock', action: 'time', disabled: true },
  { shortcut: 'L', label: 'Load Truck', action: 'load', disabled: true },
  { shortcut: 'P', label: 'Package Lookahead', action: 'package', disabled: true },
  { shortcut: 'H', label: 'Prepaid Acceptance', action: 'prepaid', disabled: true },
  { shortcut: '7', label: 'Dynamic Delivery', action: 'delivery', disabled: true },
  { shortcut: '3', label: 'Settings', action: 'settings', disabled: true },
];

const MenuScreen = ({ navigation }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleSelect = (index, item) => {
    setSelectedIndex(index);

    if (item.disabled) {
      Alert.alert('UNAVAILABLE', 'This function is not available in demo mode.');
      return;
    }

    switch (item.action) {
      case 'inspect':
        navigation.navigate('Capture');
        break;
      case 'report':
        Alert.alert('NO DATA', 'No previous inspection report available.');
        break;
      default:
        break;
    }
  };

  const handleEnter = () => {
    const item = MENU_ITEMS[selectedIndex];
    handleSelect(selectedIndex, item);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScannerHeader title="On Street Menu" />
      <ScrollView style={styles.content}>
        {MENU_ITEMS.map((item, index) => (
          <ScannerButton
            key={item.shortcut}
            shortcut={item.shortcut}
            label={item.label}
            selected={index === selectedIndex}
            disabled={item.disabled}
            onPress={() => handleSelect(index, item)}
          />
        ))}
      </ScrollView>
      <ScannerNav
        onEsc={() => {}}
        onEnter={handleEnter}
        enterLabel="ENTER"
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
  },
});

export default MenuScreen;
