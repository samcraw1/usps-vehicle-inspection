import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';

const ScannerButton = ({ shortcut, label, onPress, selected = false, disabled = false }) => (
  <TouchableOpacity
    style={[
      styles.button,
      selected && styles.buttonSelected,
      disabled && styles.buttonDisabled
    ]}
    onPress={onPress}
    disabled={disabled}
  >
    <Text style={[
      styles.shortcut,
      selected && styles.textSelected,
      disabled && styles.textDisabled
    ]}>
      {shortcut}
    </Text>
    <Text style={[
      styles.label,
      selected && styles.textSelected,
      disabled && styles.textDisabled
    ]}>
      {label}
    </Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    backgroundColor: '#c9d7df',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#a0b0b8',
  },
  buttonSelected: {
    backgroundColor: '#ffc000',
  },
  buttonDisabled: {
    backgroundColor: '#c9d7df',
  },
  shortcut: {
    color: '#000000',
    fontWeight: 'bold',
    width: 28,
    fontSize: 14,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  label: {
    color: '#000000',
    fontSize: 14,
    fontFamily: 'monospace',
  },
  textSelected: {
    color: '#000000',
    fontWeight: 'bold',
  },
  textDisabled: {
    color: '#6e7a82',
  },
});

export default ScannerButton;
