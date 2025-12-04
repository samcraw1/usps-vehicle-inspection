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
      'Inspection Submitted',
      'Vehicle inspection report has been saved.',
      [{ text: 'OK', onPress: () => navigation.navigate('Menu') }]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScannerHeader title="Inspection Results" />
      <ScrollView style={styles.content}>
        <StatusBadge status={status} />

        <Text style={styles.issuesHeader}>
          Issues Found: {issues.length}
        </Text>

        {issues.map((issue, index) => (
          <IssueCard
            key={index}
            issue={issue.issue}
            location={issue.location}
            severity={issue.severity}
          />
        ))}

        {summary ? (
          <View style={styles.summaryContainer}>
            <Text style={styles.summaryLabel}>Summary:</Text>
            <Text style={styles.summaryText}>{summary}</Text>
          </View>
        ) : null}

        {issues.length === 0 && (
          <Text style={styles.noIssues}>No issues detected. Vehicle OK for route.</Text>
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
    backgroundColor: '#1a1a1a',
  },
  content: {
    flex: 1,
  },
  issuesHeader: {
    color: '#ffffff',
    fontSize: 16,
    marginHorizontal: 20,
    marginVertical: 10,
  },
  summaryContainer: {
    marginHorizontal: 20,
    marginVertical: 15,
    padding: 10,
    backgroundColor: '#2a2a2a',
    borderRadius: 3,
  },
  summaryLabel: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 5,
  },
  summaryText: {
    color: '#ffffff',
    fontSize: 14,
  },
  noIssues: {
    color: '#00aa00',
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 20,
    marginHorizontal: 20,
  },
});

export default ResultsScreen;
