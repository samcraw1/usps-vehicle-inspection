import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const IssueCard = ({ issue, location, severity }) => {
  const getBorderColor = () => {
    switch (severity) {
      case 'HIGH':
        return '#cc0000';
      case 'MEDIUM':
        return '#ffaa00';
      case 'LOW':
        return '#00aa00';
      default:
        return '#ffaa00';
    }
  };

  const getSeverityIcon = () => {
    switch (severity) {
      case 'HIGH':
        return '\u2717'; // x mark
      case 'MEDIUM':
        return '\u26A0'; // warning
      case 'LOW':
        return '\u2139'; // info
      default:
        return '\u26A0';
    }
  };

  return (
    <View style={[styles.card, { borderLeftColor: getBorderColor() }]}>
      <Text style={styles.issue}>
        {getSeverityIcon()} {issue}
      </Text>
      <Text style={styles.location}>{location}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#2a2a2a',
    padding: 12,
    marginHorizontal: 20,
    marginVertical: 5,
    borderRadius: 3,
    borderLeftWidth: 4,
  },
  issue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  location: {
    color: '#aaaaaa',
    fontSize: 12,
    marginTop: 4,
  },
});

export default IssueCard;
