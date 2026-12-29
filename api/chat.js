export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { prompt } = req.body || {};
  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required" });
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
  const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID;

  try {
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const geminiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: "You are Jarvis. Reply briefly, politely, and clearly in Hinglish if the user speaks Hinglish."
            }
          ]
        },
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const geminiData = await geminiRes.json();
    const replyText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Sorry sir, kuch error aa gaya.";

    let audioBase64 = null;
    if (ELEVENLABS_API_KEY && ELEVENLABS_VOICE_ID) {
      const ttsRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${ELEVENLABS_VOICE_ID}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            Accept: "audio/mpeg"
          },
          body: JSON.stringify({
            text: replyText,
            model_id: "eleven_multilingual_v2"
          })
        }
      );

      if (ttsRes.ok) {
        const arrayBuffer = await ttsRes.arrayBuffer();
        audioBase64 = Buffer.from(arrayBuffer).toString("base64");
      }
    }

    return res.status(200).json({ text: replyText, audioBase64 });
  } catch (err) {
    return res.status(500).json({ error: "Server error", details: err.message });
  }
}
