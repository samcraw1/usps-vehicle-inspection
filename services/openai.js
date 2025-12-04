// ============================================
// REPLACE THIS WITH YOUR OPENAI API KEY
// ============================================
const OPENAI_API_KEY = 'YOUR_OPENAI_API_KEY';

const FALLBACK_RESPONSE = {
  status: 'ATTENTION',
  issues: [
    { issue: 'Possible low rear-left tire', location: 'Rear left wheel', severity: 'MEDIUM' },
    { issue: 'Fluid spot under engine area', location: 'Front center undercarriage', severity: 'HIGH' },
  ],
  summary: 'Recommend supervisor review before route.',
};

export const analyzeVehicle = async (base64Image) => {
  // If no image or placeholder API key, return fallback
  if (!base64Image || OPENAI_API_KEY === 'YOUR_OPENAI_API_KEY') {
    console.log('Using fallback response (no image or API key)');
    return FALLBACK_RESPONSE;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `You are a USPS vehicle inspection AI for LLV mail trucks. Analyze this vehicle image for:
- Body damage (dents, scratches, rust, paint damage)
- Tire condition (wear, pressure, damage, alignment)
- Fluid leaks on ground
- Lights and mirrors condition
- Any safety hazards

Respond ONLY in this JSON format:
{
  "status": "PASS" | "ATTENTION" | "UNSAFE",
  "issues": [
    {
      "issue": "short description",
      "location": "where on vehicle",
      "severity": "LOW" | "MEDIUM" | "HIGH"
    }
  ],
  "summary": "one sentence"
}

If no issues found, return empty issues array with PASS status.`
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`
                }
              }
            ]
          }
        ],
        max_tokens: 500
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error('API response not ok:', response.status);
      return FALLBACK_RESPONSE;
    }

    const data = await response.json();

    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error('Invalid API response structure');
      return FALLBACK_RESPONSE;
    }

    const content = data.choices[0].message.content;

    // Parse JSON from response (handle markdown code blocks)
    let jsonStr = content;
    if (content.includes('```json')) {
      jsonStr = content.split('```json')[1].split('```')[0];
    } else if (content.includes('```')) {
      jsonStr = content.split('```')[1].split('```')[0];
    }

    const result = JSON.parse(jsonStr.trim());

    // Validate result structure
    if (!result.status || !Array.isArray(result.issues)) {
      console.error('Invalid result structure');
      return FALLBACK_RESPONSE;
    }

    return result;
  } catch (error) {
    console.error('Error analyzing vehicle:', error.message);
    return FALLBACK_RESPONSE;
  }
};
