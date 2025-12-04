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
        return '\u2713'; // checkmark
      case 'ATTENTION':
        return '\u26A0'; // warning
      case 'UNSAFE':
        return '\u2717'; // x mark
      default:
        return '\u2713';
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
    padding: 15,
    marginHorizontal: 20,
    marginVertical: 10,
    borderRadius: 3,
    alignItems: 'center',
  },
  text: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  pass: {
    backgroundColor: '#00aa00',
  },
  attention: {
    backgroundColor: '#ffaa00',
  },
  unsafe: {
    backgroundColor: '#cc0000',
  },
});

export default StatusBadge;
