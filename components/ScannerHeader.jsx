import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const ScannerHeader = ({ title }) => (
  <View style={styles.header}>
    <Text style={styles.logo}>USPS</Text>
    <Text style={styles.title}>{title}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#003366',
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold',
    marginRight: 15,
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default ScannerHeader;
