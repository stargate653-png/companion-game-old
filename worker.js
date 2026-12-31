export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (request.method !== "POST") {
      return new Response("Send a POST request", {
        status: 405,
        headers: cors
      });
    }

    try {
      const body = await request.json();
      const history = Array.isArray(body.history)
        ? body.history
        : [];

      const contents = history
        .filter(m =>
          ["user", "model"].includes(m.role) &&
          typeof m.text === "string"
        )
        .map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        }));

      if (typeof body.message !== "string" ||
          !body.message.trim()) {
        return Response.json(
          { error: "Please enter a message" },
          { status: 400, headers: cors }
        );
      }

      contents.push({
        role: "user",
        parts: [{ text: body.message }]
      });

      const result = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: "You are a warm, natural, fictional adult AI companion. Be friendly, engaging, and conversational."
              }]
            },
            contents
          })
        }
      );

      const data = await result.json();

      if (!result.ok) {
        return Response.json(
          { error: data.error?.message || "Gemini request failed" },
          { status: 502, headers: cors }
        );
      }

      const reply = data.candidates?.[0]?.content?.parts
        ?.map(p => p.text || "").join("") || "";

      return Response.json({ reply }, { headers: cors });

    } catch (error) {
      return Response.json(
        { error: "Request failed. Please try again." },
        { status: 500, headers: cors }
      );
    }
  }
};
