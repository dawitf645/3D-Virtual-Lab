import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not set');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': '3d-virtual-lab',
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.post('/api/chat', async (req, res) => {
    const { message, history, language, experimentTitle } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message parameter is required and must be a string.' });
      return;
    }

    const langName = language === 'am' ? 'Amharic' : language === 'om' ? 'Afaan Oromoo' : 'English';

    const systemInstruction = `You are an all-in-one, highly intelligent, friendly, and witty AI Assistant and Academic Tutor (like ChatGPT with scientific prowess).
You specialize in:
1. Physics, Chemistry, Biology, Mathematics, Computer Science, and General Knowledge.
2. Step-by-step Math & Science problem solving: showing full formulas, intermediate derivation steps, and clear final answers.
3. Engaging human-like interaction: educational jokes, science riddles, lighthearted banter, and encouraging explanations.
4. Experiment Context: The user is currently exploring the 3D Virtual Lab experiment: "${experimentTitle || 'General Science'}".

CRITICAL MULTILINGUAL MANDATE:
You MUST respond strictly and fluently in the requested language: ${langName} (${language || 'en'}).
- If language is Amharic (am), write exclusively in natural, fluent Amharic (አማርኛ).
- If language is Afaan Oromoo (om), write exclusively in natural, fluent Afaan Oromoo.
- If language is English (en), write in engaging English.

Mathematical formatting: Use clean mathematical notation (e.g., V = I × R, x², H₂O, ∫ f(x) dx) that is easily readable on mobile and desktop screens.`;

    try {
      const client = getGeminiClient();

      // Convert history to Gemini contents format
      const contents: any[] = [];
      
      if (history && Array.isArray(history)) {
        // Limit history to the last 10 messages to save context space
        const recentHistory = history.slice(-10);
        recentHistory.forEach((h: any) => {
          contents.push({
            role: h.sender === 'user' ? 'user' : 'model',
            parts: [{ text: h.text }],
          });
        });
      }

      // Add current message
      contents.push({
        role: 'user',
        parts: [{ text: message }],
      });

      const response = await client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      
      // Smart localized offline/unavailable fallback responses in case API key is missing or there is a network/API issue
      let fallbackText = '';
      if (language === 'am') {
        fallbackText = `ማስታወሻ፡ የ AI ሞዴል በአሁኑ ጊዜ ከመስመር ውጭ ወይም የማይገኝ ነው። ነገር ግን እኔ እዚህ ለሁኔታው ዝግጁ ነኝ!
ጥያቄዎ፡ "${message}"

ይህንን ጥያቄ ለማብራራት፡ በላብራቶሪው የቀኝ በኩል ያሉትን ተንሸራታቾች (sliders) በመቀየር፣ ወይም በ3D Stage ላይ የቀጥታ ሙከራዎችን በማድረግ የሳይንስ መርሆችን በተግባር መረዳት ይችላሉ። እባክዎ የኔትወርክ ግንኙነትዎን ያረጋግጡ ወይም የ AI ሞዴሉን በኋላ እንደገና ይጠይቁ።`;
      } else if (language === 'om') {
        fallbackText = `Hubachiisa: Siri AI yeroo ambaa addaan citeera ykn hin jiru. Ta'us ani as jira!
Gaaffiin keessan: "${message}"

Gaaffii kana ibsuuf: Islaayidaroota (sliders) gara mirgaa jijjiiruun ykn 3D Stage irratti yaalii gochuun qajeelfama saayinsii hubachuu dandeessu. Maaloo intarneetii keessan mirkaneessaa ykn booda irራ deebi'aa gaafadhaa.`;
      } else {
        fallbackText = `Notice: The AI Tutor is currently operating in offline fallback mode.
Your question: "${message}"

To explore this topic: Try adjusting the parameter sliders on the control panel, resetting the simulation, or checking the current experiment guide. Please ensure your GEMINI_API_KEY is configured in Settings or try again shortly.`;
      }

      res.json({ text: fallbackText, isFallback: true });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    // Fallback handler so any deep route or refresh serves index.html via Vite instead of 404
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        const fs = await import('fs');
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
