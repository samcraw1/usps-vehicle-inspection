const config = require('../config');
const logger = require('./logger');
const Notification = require('../models/Notification');

let firebaseAdmin = null;

function initializeFirebase() {
  if (firebaseAdmin) return firebaseAdmin;

  try {
    const admin = require('firebase-admin');

    if (config.push.fcm.projectId && config.push.fcm.clientEmail && config.push.fcm.privateKey) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: config.push.fcm.projectId,
          clientEmail: config.push.fcm.clientEmail,
          privateKey: config.push.fcm.privateKey,
        }),
      });
      firebaseAdmin = admin;
      logger.info('Firebase Admin SDK initialized');
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
      firebaseAdmin = admin;
      logger.info('Firebase Admin SDK initialized with default credentials');
    } else {
      logger.warn('Firebase credentials not configured - push notifications disabled');
      return null;
    }

    return firebaseAdmin;
  } catch (err) {
    logger.error('Firebase initialization failed', { error: err.message });
    return null;
  }
}

async function sendPushNotification(userId, { title, body, data = {} }) {
  const admin = initializeFirebase();
  if (!admin) {
    logger.warn('Push notification skipped - Firebase not initialized', { userId });
    return { success: false, error: 'Push notifications not configured' };
  }

  const tokens = await Notification.getActivePushTokens(userId);
  if (!tokens.length) {
    logger.info('No active push tokens for user', { userId });
    return { success: false, error: 'No active push tokens' };
  }

  const results = [];

  for (const tokenRecord of tokens) {
    try {
      const message = {
        notification: { title, body },
        data: Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, String(v)])
        ),
        token: tokenRecord.token,
        android: {
          priority: 'high',
          notification: {
            channelId: 'inspection-alerts',
            priority: 'high',
          },
        },
        apns: {
          payload: {
            aps: {
              alert: { title, body },
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await admin.messaging().send(message);
      logger.info('Push notification sent', { userId, token: tokenRecord.token.substring(0, 10) + '...', response });
      results.push({ tokenId: tokenRecord.id, success: true });
    } catch (err) {
      logger.error('Push notification failed', { userId, error: err.message, code: err.code });

      // Deactivate invalid tokens
      if (
        err.code === 'messaging/invalid-registration-token' ||
        err.code === 'messaging/registration-token-not-registered'
      ) {
        await Notification.deactivatePushToken(tokenRecord.token);
        logger.info('Deactivated invalid push token', { token: tokenRecord.token.substring(0, 10) + '...' });
      }

      results.push({ tokenId: tokenRecord.id, success: false, error: err.message });
    }
  }

  return { success: results.some((r) => r.success), results };
}

async function sendToMultipleUsers(userIds, { title, body, data = {} }) {
  const results = await Promise.allSettled(
    userIds.map((userId) => sendPushNotification(userId, { title, body, data }))
  );

  return results.map((result, index) => ({
    userId: userIds[index],
    ...(result.status === 'fulfilled' ? result.value : { success: false, error: result.reason?.message }),
  }));
}

async function sendInspectionUnsafeAlert(userId, inspection) {
  return sendPushNotification(userId, {
    title: 'UNSAFE Vehicle Alert',
    body: `Vehicle ${inspection.vehicle_id} has been flagged as UNSAFE. Immediate attention required.`,
    data: {
      type: 'inspection_unsafe',
      inspectionId: inspection.id,
      vehicleId: inspection.vehicle_id,
    },
  });
}

async function sendReviewRequiredNotification(supervisorId, inspection) {
  return sendPushNotification(supervisorId, {
    title: 'Inspection Review Required',
    body: `A new vehicle inspection for ${inspection.vehicle_id} requires your review.`,
    data: {
      type: 'supervisor_review_required',
      inspectionId: inspection.id,
      vehicleId: inspection.vehicle_id,
    },
  });
}

async function sendReviewCompleteNotification(driverId, inspection, review) {
  return sendPushNotification(driverId, {
    title: `Inspection ${review === 'approved' ? 'Approved' : 'Rejected'}`,
    body: `Your inspection for vehicle ${inspection.vehicle_id} has been ${review}.`,
    data: {
      type: 'supervisor_review_complete',
      inspectionId: inspection.id,
      review,
    },
  });
}

module.exports = {
  initializeFirebase,
  sendPushNotification,
  sendToMultipleUsers,
  sendInspectionUnsafeAlert,
  sendReviewRequiredNotification,
  sendReviewCompleteNotification,
};
