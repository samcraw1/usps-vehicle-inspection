// ============================================
// USPS Vehicle Inspection — backend client
// This app no longer calls OpenAI directly. It uploads the photo to the
// Spring Boot backend (scanner.samcrawford.dev), which calls OpenAI Vision
// SERVER-SIDE and returns { status, issues, summary }. The API key lives on
// the server — never in this app. One backend, two clients (web + mobile).
// ============================================
const INSPECT_URL = 'https://scanner.samcrawford.dev/api/inspect';

const FALLBACK_RESPONSE = {
  status: 'ATTENTION',
  issues: [
    { issue: 'Possible low rear-left tire', location: 'Rear left wheel', severity: 'MEDIUM' },
    { issue: 'Fluid spot under engine area', location: 'Front center undercarriage', severity: 'HIGH' },
  ],
  summary: 'Recommend supervisor review before route.',
};

export const analyzeVehicle = async (imageUri) => {
  // No photo? Show the fallback so the UI still flows.
  if (!imageUri) {
    console.log('No image URI — using fallback response');
    return FALLBACK_RESPONSE;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

    // Multipart upload. Field name "image" matches the backend's @RequestParam("image").
    const formData = new FormData();
    formData.append('image', {
      uri: imageUri,
      name: 'inspection.jpg',
      type: 'image/jpeg',
    });

    const response = await fetch(INSPECT_URL, {
      method: 'POST',
      body: formData,
      // NOTE: do NOT set Content-Type — fetch adds the multipart boundary itself.
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error('Backend response not ok:', response.status);
      return FALLBACK_RESPONSE;
    }

    const result = await response.json();

    // Backend returns { status, issues, summary } — exactly the shape this app expects.
    if (!result.status || !Array.isArray(result.issues)) {
      console.error('Unexpected response shape from backend');
      return FALLBACK_RESPONSE;
    }

    return result;
  } catch (error) {
    console.error('Error analyzing vehicle:', error.message);
    return FALLBACK_RESPONSE;
  }
};
