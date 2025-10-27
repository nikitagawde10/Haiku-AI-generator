import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Sparkles, Loader2, Wand2, BookOpen } from "lucide-react";
import "./HaikuGenerator.css";

export default function HaikuGenerator() {
  const [userInput, setUserInput] = useState("");
  const [mood, setMood] = useState("meaningful");
  const [numHaikus, setNumHaikus] = useState(1);
  const [haikus, setHaikus] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // load Puter.js once
  useEffect(() => {
    (async () => {
      if (!window.puter) {
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "https://js.puter.com/v2/";
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        }).catch(() => {});
      }
    })();
  }, []);

  const moods = useMemo(
    () => [
      { value: "happy", label: "Happy 😊" },
      { value: "funny", label: "Funny 😄" },
      { value: "meaningful", label: "Meaningful 🤔" },
      { value: "sad", label: "Sad 😢" },
      { value: "romantic", label: "Romantic 💕" },
    ],
    []
  );

  async function generateHaikus() {
    if (!userInput.trim()) {
      setError("Please enter a description first!");
      return;
    }
    setIsLoading(true);
    setError("");
    setHaikus([]);

    try {
      if (!window.puter?.ai?.chat) {
        throw new Error(
          "Puter AI not available. Check your network or try again."
        );
      }

      const prompt = `Based on this experience: "${userInput}"

Create ${numHaikus} haiku${numHaikus > 1 ? "s" : ""} with a ${mood} tone.

Requirements:
- Follow the 5-7-5 haiku structure
- Capture the essence of the experience
- Use a ${mood} perspective
${numHaikus > 1 ? "- Make each haiku unique and number them" : ""}
Return each haiku on 3 separate lines.`;

      const result = await window.puter.ai.chat(prompt, {
        model: "gpt-4o-mini",
      });

      // Use new helper to extract text from result
      const text = extractAssistantText(result);

      setHaikus(splitIntoHaikus(text, numHaikus));
    } catch (e) {
      console.error(e);
      setError(
        e?.message || "Failed to generate haiku. Please try again in a bit."
      );
    } finally {
      setIsLoading(false);
    }
  }

  // New helper function to normalize Puter/OpenAI-style responses into plain string
  function extractAssistantText(result) {
    if (typeof result === "string") {
      return result;
    }
    if (result?.message?.content) {
      return result.message.content;
    }
    if (Array.isArray(result?.choices)) {
      const choices = result.choices;
      if (choices.some((c) => c.message?.content)) {
        return choices
          .map((c) => c.message?.content || "")
          .filter(Boolean)
          .join("\n\n");
      } else if (choices.some((c) => c.text)) {
        return choices
          .map((c) => c.text || "")
          .filter(Boolean)
          .join("\n\n");
      }
    }
    if (Array.isArray(result?.messages)) {
      const assistantMsg = [...result.messages]
        .reverse()
        .find((m) => m.role === "assistant");
      if (assistantMsg?.content) {
        return assistantMsg.content;
      }
    }
    if (result?.output_text) {
      return result.output_text;
    }
    return String(result ?? "");
  }

  // Split the model output into an array of haiku strings (each haiku 3 lines)
  function splitIntoHaikus(text, expectedCount) {
    if (!text) return [];
    const raw = typeof text === "string" ? text : String(text);
    // Normalize bullets / numbering and split blocks
    const blocks = raw
      .replace(/\r/g, "")
      .split(/\n{2,}|(?=^\s*\d+\.\s+)/gm)
      .map((b) => b.trim())
      .filter(Boolean);

    // If the model gave a single block with multiple lines, further segment by blank lines.
    let items = blocks.length ? blocks : [raw.trim()];

    // Keep only up to expectedCount if that seems right
    if (expectedCount > 1 && items.length >= expectedCount) {
      items = items.slice(0, expectedCount);
    }

    // Ensure each item has 3 visible lines; if commas are used, split them nicely.
    // eslint-disable-next-line no-unused-vars
    return items.map((b, i) => {
      // Remove any "1." "2." prefix
      let cleaned = b.replace(/^\s*\d+\.\s*/, "");
      // Strip leading labels like "Haiku 1", "Haiku1:", "### Haiku 1"
      cleaned = cleaned.replace(
        /^(\*\*|#{1,6}\s*)?haiku\s*\d+[:.\\-]?\s*/i,
        ""
      );
      // Prefer hard line breaks. If the model used commas, convert to lines.
      const lines = cleaned.includes("\n")
        ? cleaned.split("\n")
        : cleaned.split(/\s*,\s*/);
      const trimmed = lines.map((l) => l.trim()).filter(Boolean);
      return trimmed.slice(0, 3).join("\n");
    });
  }

  return (
    <div className="hk-page">
      {/* header */}
      <header className="hk-header">
        <div className="hk-title">
          <Sparkles className="hk-title-icon" />
          <h1>AI Haiku Generator</h1>
          <Sparkles className="hk-title-icon" />
        </div>
        <p className="hk-sub">
          Transform your experiences into beautiful haikus
        </p>
      </header>

      {/* 2-column shell */}
      <main className="hk-grid">
        {/* LEFT: inputs */}
        <section className="hk-card">
          <label className="hk-label">Describe Your Experience</label>
          <textarea
            className="hk-textarea"
            value={userInput}
            onChange={(e) => {
              setUserInput(e.target.value);
              setError("");
            }}
            placeholder="e.g., I was walking on a promenade during sunset…"
          />

          <div className="hk-row">
            <div className="hk-col">
              <label className="hk-label">Haiku Mood</label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="hk-select"
              >
                {moods.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="hk-col">
              <label className="hk-label">Number of Haikus (1–5)</label>
              <input
                type="number"
                min={1}
                max={5}
                value={numHaikus}
                onChange={(e) =>
                  setNumHaikus(
                    Math.min(5, Math.max(1, parseInt(e.target.value) || 1))
                  )
                }
                className="hk-input"
              />
            </div>
          </div>

          <button
            onClick={generateHaikus}
            disabled={isLoading || !userInput.trim()}
            className="hk-btn"
          >
            {isLoading ? (
              <>
                <Loader2 className="hk-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles />
                Generate Haikus
              </>
            )}
          </button>

          {error && <div className="hk-error">{error}</div>}
        </section>

        {/* RIGHT: output */}
        <section className="hk-card">
          <div className="hk-right-header">
            <BookOpen className="hk-right-icon" />
            <h2>
              Your {mood.charAt(0).toUpperCase() + mood.slice(1)}{" "}
              {haikus.length > 1 ? "Haikus" : "Haiku"}
            </h2>
          </div>

          {haikus.length === 0 ? (
            <div className="hk-placeholder">
              Your haikus will appear here ✨
            </div>
          ) : (
            <div className="hk-list">
              {haikus.map((h, i) => (
                <article className="hk-haiku" key={i}>
                  <div className="hk-haiku-title">Haiku {i + 1}</div>
                  <div className="hk-markdown">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        p: ({ children }) => (
                          <p className="hk-line">{children}</p>
                        ),
                        br: () => <br />,
                      }}
                    >
                      {h.replace(/\n/g, "  \n")}
                    </ReactMarkdown>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="hk-foot">
        ✨ Powered by Puter.js (Free AI API) · 🔓 No API Key Required · ⚡
        Instant Setup
      </footer>
    </div>
  );
}
