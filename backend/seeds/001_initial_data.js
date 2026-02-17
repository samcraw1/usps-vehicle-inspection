const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

exports.seed = async function (knex) {
  // Clear existing data
  await knex('legal_acceptances').del();
  await knex('data_retention_logs').del();
  await knex('legal_documents').del();
  await knex('push_tokens').del();
  await knex('notification_preferences').del();
  await knex('notifications').del();
  await knex('audit_logs').del();
  await knex('inspections').del();
  await knex('users').del();

  // Create default admin user
  const adminId = uuidv4();
  const adminPassword = await bcrypt.hash('Admin@12345678', 12);

  await knex('users').insert({
    id: adminId,
    employee_id: 'ADMIN001',
    email: 'admin@usps-inspection.gov',
    password_hash: adminPassword,
    first_name: 'System',
    last_name: 'Administrator',
    role: 'admin',
    district: 'HQ',
    facility: 'Headquarters',
    email_verified: true,
    is_active: true,
  });

  // Create sample supervisor
  const supervisorId = uuidv4();
  const supervisorPassword = await bcrypt.hash('Super@12345678', 12);

  await knex('users').insert({
    id: supervisorId,
    employee_id: 'SUP001',
    email: 'supervisor@usps-inspection.gov',
    password_hash: supervisorPassword,
    first_name: 'Jane',
    last_name: 'Smith',
    role: 'supervisor',
    district: 'Northeast',
    facility: 'Boston Processing Center',
    email_verified: true,
    is_active: true,
  });

  // Create sample driver
  const driverId = uuidv4();
  const driverPassword = await bcrypt.hash('Driver@12345678', 12);

  await knex('users').insert({
    id: driverId,
    employee_id: 'DRV001',
    email: 'driver@usps-inspection.gov',
    password_hash: driverPassword,
    first_name: 'John',
    last_name: 'Doe',
    role: 'driver',
    district: 'Northeast',
    facility: 'Boston Processing Center',
    email_verified: true,
    is_active: true,
  });

  // Create legal documents
  const tosId = uuidv4();
  const privacyId = uuidv4();
  const inspectionLiabilityId = uuidv4();

  await knex('legal_documents').insert([
    {
      id: tosId,
      slug: 'terms-of-service',
      title: 'Terms of Service',
      content: `USPS Vehicle Inspection System - Terms of Service\n\n1. ACCEPTANCE OF TERMS\nBy accessing and using the USPS Vehicle Inspection System ("the System"), you agree to be bound by these Terms of Service.\n\n2. AUTHORIZED USE\nThe System is authorized for use by USPS employees only for official vehicle inspection purposes.\n\n3. USER RESPONSIBILITIES\n- Conduct thorough and accurate vehicle inspections\n- Report all safety concerns immediately\n- Maintain confidentiality of inspection data\n- Use the System only for its intended purpose\n\n4. DATA ACCURACY\nUsers are responsible for ensuring the accuracy of all inspection data entered into the System.\n\n5. COMPLIANCE\nAll users must comply with USPS safety regulations, federal transportation safety standards, and applicable laws.\n\n6. MODIFICATIONS\nUSPS reserves the right to modify these terms at any time. Users will be notified of material changes.`,
      version: '1.0.0',
      type: 'terms_of_service',
      requires_acceptance: true,
      is_active: true,
      effective_date: new Date().toISOString(),
    },
    {
      id: privacyId,
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      content: `USPS Vehicle Inspection System - Privacy Policy\n\n1. INFORMATION COLLECTED\nThe System collects: employee identification, inspection data, vehicle photographs, location data, and device information.\n\n2. USE OF INFORMATION\nCollected information is used for: vehicle safety monitoring, compliance reporting, fleet management, and safety analytics.\n\n3. DATA RETENTION\nInspection records are retained for 7 years per federal record-keeping requirements. Audit logs are retained for 10 years.\n\n4. DATA SECURITY\nAll data is encrypted in transit and at rest. Access is controlled through role-based permissions.\n\n5. DISCLOSURE\nData may be disclosed to: USPS management, federal safety regulators, and law enforcement when required by law.\n\n6. YOUR RIGHTS\nYou may request access to your inspection records through your supervisor or the system administrator.`,
      version: '1.0.0',
      type: 'privacy_policy',
      requires_acceptance: true,
      is_active: true,
      effective_date: new Date().toISOString(),
    },
    {
      id: inspectionLiabilityId,
      slug: 'inspection-liability',
      title: 'Inspection Liability Agreement',
      content: `USPS Vehicle Inspection System - Inspection Liability Agreement\n\n1. INSPECTOR CERTIFICATION\nBy using this system, I certify that I am qualified to perform vehicle safety inspections.\n\n2. ACCURACY ATTESTATION\nI attest that all inspection findings are accurate and complete to the best of my knowledge.\n\n3. SAFETY OBLIGATION\nI understand that I have a duty to report all safety hazards immediately and that failing to do so may result in disciplinary action.\n\n4. DIGITAL SIGNATURE\nSubmitting an inspection constitutes a digital signature equivalent to a written signature.\n\n5. LIABILITY\nI understand that deliberate falsification of inspection records is a violation of federal regulations and may result in termination and legal action.`,
      version: '1.0.0',
      type: 'inspection_liability',
      requires_acceptance: true,
      is_active: true,
      effective_date: new Date().toISOString(),
    },
  ]);

  console.log('Seed data created successfully');
  console.log('Default admin credentials: admin@usps-inspection.gov / Admin@12345678');
  console.log('Default supervisor credentials: supervisor@usps-inspection.gov / Super@12345678');
  console.log('Default driver credentials: driver@usps-inspection.gov / Driver@12345678');
};
