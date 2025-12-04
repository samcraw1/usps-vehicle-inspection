import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const StatusBadge = ({ status }) => {
  const getStatusStyle = () => {
    switch (status) {
      case 'PASS':
        return styles.pass;
      case 'ATTENTION':
        return styles.attention;
      case 'UNSAFE':
        return styles.unsafe;
      default:
        return styles.pass;
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'PASS':
        return '[OK]';
      case 'ATTENTION':
        return '[!!]';
      case 'UNSAFE':
        return '[XX]';
      default:
        return '[OK]';
    }
  };

  return (
    <View style={[styles.badge, getStatusStyle()]}>
      <Text style={styles.text}>
        {getStatusIcon()} {status}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    marginHorizontal: 0,
    marginVertical: 0,
    borderRadius: 0,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#000000',
  },
  text: {
    color: '#000000',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  pass: {
    backgroundColor: '#00aa00',
  },
  attention: {
    backgroundColor: '#ffc000',
  },
  unsafe: {
    backgroundColor: '#cc0000',
  },
});

export default StatusBadge;
