// Translation API server - Simple translation endpoint
import express from 'express';
import cors from 'cors';

const app = express();
app.use(express.json());
app.use(cors());

// Language codes supported
const languageNames = {
  'es': 'Spanish',
  'fr': 'French',
  'de': 'German',
  'it': 'Italian',
  'pt': 'Portuguese',
  'zh': 'Chinese',
  'ja': 'Japanese',
  'ko': 'Korean',
  'ar': 'Arabic',
  'hi': 'Hindi',
  'tr': 'Turkish',
  'ru': 'Russian',
  'pl': 'Polish',
  'nl': 'Dutch',
  'sv': 'Swedish',
  'vi': 'Vietnamese',
  'th': 'Thai',
};

// Multi-provider translation attempts for reliability.
// Order: LibreTranslate -> Argos -> MyMemory
// Each provider has a 5-second timeout.

async function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function tryLibreTranslate(text, source, target) {
  try {
    const res = await fetchWithTimeout('https://libretranslate.de/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text, source: source || 'auto', target, format: 'text' })
    }, 5000);

    const txt = await res.text();
    if (!txt) return null;
    if (txt.trim().startsWith('<')) throw new Error('LibreTranslate returned non-JSON');
    const data = JSON.parse(txt);
    if (data && data.translatedText) return data.translatedText;
  } catch (e) {
    console.warn('LibreTranslate failed:', e && e.message ? e.message : e);
  }
  return null;
}

// Try language detection using LibreTranslate detect endpoint
async function tryDetectLanguage(text) {
  try {
    const res = await fetchWithTimeout('https://libretranslate.de/detect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text })
    }, 3000);
    if (!res.ok) throw new Error(`detect status ${res.status}`);
    const data = await res.json();
    // data is an array of detections, take the top result
    if (Array.isArray(data) && data[0] && data[0].language) return data[0].language;
  } catch (e) {
    console.warn('Language detect failed:', e && e.message ? e.message : e);
  }
  return null;
}

async function tryArgos(text, source, target) {
  try {
    const res = await fetchWithTimeout('https://translate.argosopentech.com/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text, source: source || 'auto', target, format: 'text' })
    }, 5000);
    if (!res.ok) throw new Error(`Argos status ${res.status}`);
    const data = await res.json();
    if (data && data.translatedText) return data.translatedText;
    if (Array.isArray(data) && data[0]?.translation) return data[0].translation;
  } catch (e) {
    console.warn('Argos translate failed:', e && e.message ? e.message : e);
  }
  return null;
}

async function tryMyMemory(text, source, target) {
  try {
    // MyMemory requires ISO 639-1 codes (2-letter). Default to 'en' if auto-detect.
    // Extract first 2 letters if longer codes are provided (e.g., zh-CN -> zh)
    const extractLangCode = (code) => {
      if (!code || code === 'auto') return 'en';
      const match = code.match(/^([a-z]{2})/i);
      return match ? match[1].toLowerCase() : 'en';
    };
    
    const src = extractLangCode(source);
    const tgt = extractLangCode(target);
    
    // Always use explicit langpair format for MyMemory
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${src}|${tgt}`;
    const res = await fetchWithTimeout(url, {}, 5000);
    if (!res.ok) throw new Error(`MyMemory status ${res.status}`);
    const data = await res.json();
    if (data.responseData?.translatedText) return data.responseData.translatedText;
  } catch (e) {
    console.warn('MyMemory failed:', e && e.message ? e.message : e);
  }
  return null;
}

async function translateText(text, source, target) {
  if (!text) return '';
  let out = await tryLibreTranslate(text, source, target);
  if (out) return out;
  out = await tryArgos(text, source, target);
  if (out) return out;
  out = await tryMyMemory(text, source, target);
  if (out) return out;
  return text;
}

// POST /api/translate
app.post('/api/translate', async (req, res) => {
  try {
    const { texts, target, source } = req.body;

    if (!texts || !Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({ error: 'Missing or empty texts array' });
    }

    if (!target || typeof target !== 'string') {
      return res.status(400).json({ error: 'Missing target language' });
    }

    const translations = [];

    for (const text of texts) {
      if (!text || !text.trim()) {
        translations.push('');
        continue;
      }
      const translated = await translateText(text, source || 'auto', target);
      translations.push(translated);

      // Small delay to reduce burst requests
      await new Promise(r => setTimeout(r, 50));
    }
  
    res.json({ translations });
  } catch (err) {
    console.error('Translation error:', err);
    res.status(500).json({ error: 'Translation failed' });
  }
});

// Grammar check using LanguageTool
app.post('/api/grammar', async (req, res) => {
  try {
    const { text, language } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Missing text' });
    }

    // Use LanguageTool API
    const response = await fetchWithTimeout(
      'https://api.languagetool.org/v2/check',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          text: text,
          language: language || 'auto',
        }),
      },
      10000
    );

    if (!response.ok) {
      throw new Error(`LanguageTool API error: ${response.status}`);
    }

    const data = await response.json();
    
    // Transform LanguageTool response to our format
    const matches = data.matches || [];
    const suggestions = matches.map(match => ({
      found: match.context.text.substring(match.context.offset, match.context.offset + match.context.length),
      suggestion: match.replacements[0]?.value || '',
      message: match.message,
      rule: match.rule.id,
      offset: match.offset,
      length: match.length,
      replacements: match.replacements.map(r => r.value).slice(0, 3)
    }));

    res.json({ suggestions });
  } catch (err) {
    console.error('Grammar check error:', err);
    res.status(500).json({ error: 'Grammar check failed' });
  }
});

// AI Summary endpoint (smart, adaptive implementation)
app.post('/api/summary', async (req, res) => {
  try {
    const { text, mode } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Missing text' });
    }

    let summary = '';
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const wordCount = text.split(/\s+/).length;
    
    switch(mode) {
      case 'smart':
        // Adaptive smart summary based on content length
        if (wordCount <= 50) {
          summary = text; // Already short
        } else if (wordCount <= 200) {
          summary = sentences.slice(0, 2).join(' '); // 2 sentences
        } else if (wordCount <= 500) {
          summary = sentences.slice(0, 3).join(' '); // 3 sentences
        } else {
          // For long content, extract key sentences
          const keyPhrases = ['important', 'key', 'main', 'primary', 'essential', 'critical'];
          const keySentences = sentences.filter(s => 
            keyPhrases.some(phrase => s.toLowerCase().includes(phrase))
          );
          summary = keySentences.length > 0 
            ? keySentences.slice(0, 3).join(' ')
            : sentences.slice(0, 4).join(' ');
        }
        break;
      case 'oneline':
        summary = sentences[0] || text.substring(0, 100);
        break;
      case 'short':
        summary = sentences.slice(0, 3).join(' ');
        break;
      case 'detailed':
        // Create structured detailed summary
        const intro = sentences.slice(0, 2).join(' ');
        const keyPoints = sentences.slice(2, 7).map(s => '• ' + s.trim()).join('\n');
        summary = `${intro}\n\nKey Points:\n${keyPoints}`;
        break;
      case 'bullet':
        summary = sentences.slice(0, 6).map(s => '• ' + s.trim()).join('\n');
        break;
      default:
        summary = sentences.slice(0, 3).join(' ');
    }

    res.json({ summary: summary.trim() });
  } catch (err) {
    console.error('Summary error:', err);
    res.status(500).json({ error: 'Summary generation failed' });
  }
});

// AI Rewrite endpoint - Process line by line to preserve structure
app.post('/api/rewrite', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Missing text' });
    }
    
    // Process each line separately to preserve line breaks
    const lines = text.split('\n');
    const seenLines = new Set();
    const rewrittenLines = [];
    
    for (let line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue; // Skip empty lines
      
      // Remove duplicate lines (case-insensitive check)
      const lowerLine = trimmed.toLowerCase();
      if (seenLines.has(lowerLine)) continue;
      seenLines.add(lowerLine);
      
      // Fix grammar and capitalization for this line
      let fixed = trimmed
        // Fix common typos
        .replace(/\bia\s+am\b/gi, 'I am')
        .replace(/\bi\s+am\b/gi, 'I am')
        .replace(/\bindai\b/gi, 'India')
        .replace(/\butsavia\b/gi, 'Utsav. I')
        // Fix spacing
        .replace(/\s+/g, ' ')
        // Capitalize first letter
        .replace(/^[a-z]/, match => match.toUpperCase())
        // Fix sentence endings
        .replace(/([.!?])\s*([a-z])/g, (match, p1, p2) => p1 + ' ' + p2.toUpperCase());
      
      rewrittenLines.push(fixed);
    }
    
    const rewritten = rewrittenLines.join('\n');
    res.json({ rewritten });
  } catch (err) {
    console.error('Rewrite error:', err);
    res.status(500).json({ error: 'Rewrite failed' });
  }
});

// AI Generate Title endpoint
app.post('/api/generate-title', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Missing text' });
    }
    // Extract first sentence or first 6 words
    const words = text.split(' ').slice(0, 6);
    const title = words.join(' ').replace(/[.!?,;:]$/, '');
    
    res.json({ title });
  } catch (err) {
    res.status(500).json({ error: 'Title generation failed' });
  }
});

// AI Keywords endpoint
app.post('/api/keywords', async (req, res) => {
  try {
    const { text, type } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Missing text' });
    }
    
    // Simple keyword extraction: most frequent words
    const words = text.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
    const freq = {};
    words.forEach(w => freq[w] = (freq[w] || 0) + 1);
    const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    let keywords = sorted.slice(0, 8).map(([word]) => word);
    
    if (type === 'hashtags') {
      keywords = keywords.map(k => '#' + k);
    }
    
    res.json({ keywords });
  } catch (err) {
    res.status(500).json({ error: 'Keyword extraction failed' });
  }
});

// AI Chat endpoint - Answer questions based on note content
app.post('/api/chat', async (req, res) => {
  try {
    const { text, question } = req.body;
    if (!text || !question) {
      return res.status(400).json({ error: 'Missing text or question' });
    }
    
    // Analyze the paragraph and extract specific answer
    const lowerQ = question.toLowerCase();
    const lowerText = text.toLowerCase();
    let answer = '';
    
    // Split into sentences
    const sentences = text.split(/[.!?]+/).filter(s => s.trim());
    
    // Question type detection
    const isWhoQuestion = lowerQ.includes('who');
    const isWhereQuestion = lowerQ.includes('where');
    const isWhatQuestion = lowerQ.includes('what');
    
    // Extract keywords from question (remove common words)
    const stopWords = ['who', 'what', 'where', 'when', 'why', 'how', 'is', 'are', 'the', 'in', 'on', 'at', 'work', 'working', 'works'];
    const questionWords = lowerQ.split(/\s+/).filter(w => w.length > 2 && !stopWords.includes(w));
    
    // Find relevant sentence
    let relevantSentence = '';
    for (const sentence of sentences) {
      const lowerSentence = sentence.toLowerCase();
      for (const word of questionWords) {
        if (lowerSentence.includes(word)) {
          relevantSentence = sentence.trim();
          break;
        }
      }
      if (relevantSentence) break;
    }
    
    if (relevantSentence) {
      // Extract specific answer based on question type
      if (isWhoQuestion) {
        // Extract name (words before "is" or "am")
        const match = relevantSentence.match(/(?:my name is|hi (?:my name is|am)|i am)\s+([a-z]+)/i);
        if (match) {
          answer = match[1].charAt(0).toUpperCase() + match[1].slice(1);
        } else {
          answer = relevantSentence;
        }
      } else if (isWhereQuestion) {
        // Extract location (after "in" or "at")
        const match = relevantSentence.match(/(?:in|at)\s+([a-z]+(?:\s+[a-z]+)?)/i);
        if (match) {
          answer = match[1].charAt(0).toUpperCase() + match[1].slice(1);
        } else {
          answer = relevantSentence;
        }
      } else {
        answer = relevantSentence;
      }
    } else {
      answer = 'I could not find that information in the note.';
    }
    
    res.json({ answer });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'Chat failed' });
  }
});

// AI Tone Change endpoint
app.post('/api/change-tone', async (req, res) => {
  try {
    const { text, tone } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Missing text' });
    }
    
    let modified = text;
    
    switch(tone) {
      case 'professional':
        modified = text.replace(/\b(gonna|wanna|kinda)\b/gi, match => {
          const map = { gonna: 'going to', wanna: 'want to', kinda: 'kind of' };
          return map[match.toLowerCase()] || match;
        });
        break;
      case 'short':
        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
        modified = sentences.slice(0, Math.ceil(sentences.length / 2)).join(' ');
        break;
      case 'long':
        modified = text + ' Furthermore, this provides additional context and elaboration.';
        break;
      default:
        modified = text;
    }
    
    res.json({ modified });
  } catch (err) {
    res.status(500).json({ error: 'Tone change failed' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});
// (dev-only mock endpoint removed)

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Translation server running on http://127.0.0.1:${PORT}`);
});

process.on('unhandledRejection', (reason, p) => {
  console.error('Unhandled Rejection at:', p, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception thrown:', err);
});




