import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';

const ScannerNav = ({ onEsc, onEnter, enterLabel = 'ENTER', showEnter = true }) => (
  <View style={styles.nav}>
    <TouchableOpacity onPress={onEsc} style={styles.navButton}>
      <Text style={styles.navText}>ESC</Text>
    </TouchableOpacity>
    {showEnter && (
      <TouchableOpacity onPress={onEnter} style={styles.navButton}>
        <Text style={styles.navText}>{enterLabel}</Text>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: '#003a70',
  },
  navButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  navText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
});

export default ScannerNav;
