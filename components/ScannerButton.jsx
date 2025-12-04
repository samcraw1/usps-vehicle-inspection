import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

const ScannerButton = ({ shortcut, label, onPress }) => (
  <TouchableOpacity style={styles.button} onPress={onPress}>
    <Text style={styles.shortcut}>{shortcut}</Text>
    <Text style={styles.label}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    backgroundColor: '#0066cc',
    padding: 15,
    marginVertical: 5,
    marginHorizontal: 20,
    borderRadius: 3,
  },
  shortcut: {
    color: '#ffffff',
    fontWeight: 'bold',
    width: 30,
    fontSize: 16,
  },
  label: {
    color: '#ffffff',
    fontSize: 16,
  },
});

export default ScannerButton;
