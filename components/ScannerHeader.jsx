import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const ScannerHeader = ({ title }) => (
  <View style={styles.header}>
    <View style={styles.iconPlaceholder} />
    <Text style={styles.logo}>USPS</Text>
    <Text style={styles.title}>{title.toUpperCase()}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#003a70',
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconPlaceholder: {
    width: 20,
    height: 20,
    backgroundColor: '#ffffff',
    marginRight: 8,
  },
  logo: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginRight: 10,
  },
  title: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
});

export default ScannerHeader;
