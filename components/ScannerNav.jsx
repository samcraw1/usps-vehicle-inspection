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
    padding: 15,
    backgroundColor: '#003366',
  },
  navButton: {
    padding: 10,
  },
  navText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ScannerNav;
