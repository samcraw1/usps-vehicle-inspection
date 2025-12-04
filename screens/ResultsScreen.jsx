import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, Alert } from 'react-native';
import ScannerHeader from '../components/ScannerHeader';
import ScannerNav from '../components/ScannerNav';
import StatusBadge from '../components/StatusBadge';
import IssueCard from '../components/IssueCard';

const ResultsScreen = ({ route, navigation }) => {
  const { result } = route.params || {};
  const { status = 'PASS', issues = [], summary = '' } = result || {};

  const handleSubmit = () => {
    Alert.alert(
      'SUBMITTED',
      'INSPECTION REPORT SAVED TO SYSTEM',
      [{ text: 'OK', onPress: () => navigation.navigate('Menu') }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScannerHeader title="Inspection Results" />
      <ScrollView style={styles.content}>
        <StatusBadge status={status} />

        <View style={styles.summaryRow}>
          <Text style={styles.label}>ISSUES FOUND:</Text>
          <Text style={styles.value}>{issues.length}</Text>
        </View>

        {issues.map((issue, index) => (
          <IssueCard
            key={index}
            issue={issue.issue}
            location={issue.location}
            severity={issue.severity}
          />
        ))}

        {summary ? (
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>SUMMARY:</Text>
            <Text style={styles.summaryText}>{summary.toUpperCase()}</Text>
          </View>
        ) : null}

        {issues.length === 0 && (
          <View style={styles.noIssuesBox}>
            <Text style={styles.noIssues}>[OK] NO ISSUES DETECTED</Text>
            <Text style={styles.noIssuesSub}>VEHICLE CLEARED FOR ROUTE</Text>
          </View>
        )}
      </ScrollView>
      <ScannerNav
        onEsc={() => navigation.goBack()}
        onEnter={handleSubmit}
        enterLabel="SUBMIT"
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#c9d7df',
  },
  content: {
    flex: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#c9d7df',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#a0b0b8',
  },
  label: {
    color: '#000000',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  value: {
    color: '#000000',
    fontSize: 12,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  summaryBox: {
    backgroundColor: '#003a70',
    padding: 10,
    marginTop: 10,
  },
  summaryLabel: {
    color: '#ffc000',
    fontSize: 11,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  summaryText: {
    color: '#ffffff',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  noIssuesBox: {
    backgroundColor: '#00aa00',
    padding: 15,
    marginTop: 10,
  },
  noIssues: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  noIssuesSub: {
    color: '#000000',
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginTop: 4,
  },
});

export default ResultsScreen;
