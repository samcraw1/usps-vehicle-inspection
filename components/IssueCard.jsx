import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const IssueCard = ({ issue, location, severity }) => {
  const getBorderColor = () => {
    switch (severity) {
      case 'HIGH':
        return '#cc0000';
      case 'MEDIUM':
        return '#ffc000';
      case 'LOW':
        return '#00aa00';
      default:
        return '#ffc000';
    }
  };

  const getSeverityCode = () => {
    switch (severity) {
      case 'HIGH':
        return '[!]';
      case 'MEDIUM':
        return '[*]';
      case 'LOW':
        return '[-]';
      default:
        return '[*]';
    }
  };

  return (
    <View style={[styles.card, { borderLeftColor: getBorderColor() }]}>
      <View style={styles.row}>
        <Text style={styles.severity}>{getSeverityCode()}</Text>
        <Text style={styles.issue}>{issue.toUpperCase()}</Text>
      </View>
      <Text style={styles.location}>LOC: {location.toUpperCase()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#c9d7df',
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginHorizontal: 0,
    marginVertical: 0,
    borderRadius: 0,
    borderLeftWidth: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#a0b0b8',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  severity: {
    color: '#000000',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    marginRight: 8,
  },
  issue: {
    color: '#000000',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    flex: 1,
  },
  location: {
    color: '#6e7a82',
    fontSize: 11,
    fontFamily: 'monospace',
    marginTop: 2,
    marginLeft: 28,
  },
});

export default IssueCard;
