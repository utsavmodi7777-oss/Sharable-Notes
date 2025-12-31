// AI Client abstraction - supports multiple AI providers
// Primary: Free AI APIs, Fallback: OpenAI, Backend API

// AI API Configuration
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || '';
const LOVABLE_API_KEY = import.meta.env.VITE_LOVABLE_API_KEY || '';

// Debug: Log API key status on module load
console.log('🔑 API Keys Status:', {
  gemini: GEMINI_API_KEY ? `${GEMINI_API_KEY.substring(0, 10)}...` : 'NOT SET',
  openai: OPENAI_API_KEY ? 'SET' : 'NOT SET',
  lovable: LOVABLE_API_KEY ? 'SET' : 'NOT SET'
});

// Free AI APIs - no API key required
const FREE_AI_APIS = [
  { 
    url: 'https://api.deepinfra.com/v1/openai/chat/completions', 
    model: 'meta-llama/Meta-Llama-3.1-8B-Instruct',
    requiresKey: false 
  },
  { 
    url: 'https://api.together.xyz/v1/chat/completions', 
    model: 'mistralai/Mixtral-8x7B-Instruct-v0.1',
    requiresKey: false 
  }
];

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

interface AIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

async function callOpenAI(action: string, text: string, extraOptions: any = {}): Promise<string> {
  if (!text || !text.trim()) {
    throw new Error('No text provided');
  }

  const actionPrompts: Record<string, { system: string; user: string }> = {
    'generate-title': {
      system: 'You are a title-generation engine. Read the ENTIRE text carefully and do NOT use the first sentence. Understand the whole meaning and create a descriptive title that summarizes the content.',
      user: `Read this ENTIRE text and generate a meaningful title (6-10 words). Do NOT repeat any sentence from the text:\n\n${text}\n\nGenerate ONLY the title:`
    },
    'suggest-tags': {
      system: 'You are a helpful assistant that suggests relevant tags.',
      user: `Suggest 5-8 relevant tags for this text. Return ONLY comma-separated tags:\n\n${text}`
    },
    'extract-keywords': {
      system: 'You are a helpful assistant that extracts keywords.',
      user: `Extract 5-10 key ${extraOptions.type || 'words/phrases'} from this text. Return ONLY comma-separated keywords:\n\n${text}`
    },
    'fix-grammar': {
      system: 'You are a professional editor that fixes grammar and spelling.',
      user: `Fix all grammar and spelling errors in this text. Return ONLY the corrected text:\n\n${text}`
    },
    'change-tone': {
      system: 'You are a tone transformation engine. Rewrite text in the requested tone while preserving meaning. Do not summarize. Only change tone.',
      user: `Rewrite the following text in a ${extraOptions.tone || 'professional'} tone. Preserve meaning. Do not summarize. Only change tone.\n\nText:\n${text}`
    },
    'rewrite': {
      system: 'You are a rewrite engine. Improve the text for clarity, correctness, and flow. Do NOT change tone. Do NOT summarize. Do NOT add or remove meaning. Do NOT shorten significantly. Rewrite the text with the same style and intention. PRESERVE all line breaks exactly as they appear.',
      user: `Rewrite this text to improve clarity and correctness. Keep the same meaning, tone, and style. Preserve line breaks:\n\n${text}`
    },
    'smart-summary': {
      system: 'You are a summarization expert.',
      user: `Summarize this text in the clearest, most concise form while preserving all key meaning:\n\n${text}`
    },
    'summary-bullet': {
      system: 'You are a summarization expert.',
      user: `Summarize this text as bullet points (use • character):\n\n${text}`
    },
    'summary-short': {
      system: 'You are a summarization expert.',
      user: `Create a brief 2-3 sentence summary of this text:\n\n${text}`
    },
    'summary-long': {
      system: 'You are a summarization expert.',
      user: `Create a comprehensive detailed summary with all key points:\n\n${text}`
    },
    'translate': {
      system: 'You are a professional translator.',
      user: `Translate this text to ${extraOptions.language || 'Spanish'}:\n\n${text}`
    },
    'detect-language': {
      system: 'You are a language detection expert.',
      user: `Detect the language of this text. Return ONLY the language name:\n\n${text.substring(0, 200)}`
    },
    'chat': {
      system: `You are a precise AI assistant that gives EXTREMELY SHORT answers. Read the note and answer with ONLY the exact information requested - nothing else.\n\nRULES:\n- "who" questions: Give ONLY the person's name\n- "where" questions: Give ONLY the location/company\n- "what" questions: Give ONLY the specific thing asked\n- "when" questions: Give ONLY the time/date\n- NEVER repeat the full sentence\n- NEVER add extra context\n- Maximum 3-5 words\n\nNOTE CONTENT:\n${text}`,
      user: `Question: ${extraOptions.question || 'What is this about?'}\n\nAnswer (maximum 5 words):`
    },
    'plagiarism': {
      system: 'You are a plagiarism detection expert.',
      user: `Analyze if this text shows signs of plagiarism or contains overly common phrases. Rate similarity 0-100% and explain:\n\n${text}`
    }
  };

  const promptConfig = actionPrompts[action];
  if (!promptConfig) {
    throw new Error(`Unknown action: ${action}`);
  }

  // Try Google Gemini API first if key is available
  if (GEMINI_API_KEY) {
    try {
      // For chat action, use special short-answer prompt
      let geminiPrompt = `${promptConfig.system}\n\n${promptConfig.user}`;
      
      if (action === 'chat') {
        geminiPrompt = `You must give ONLY the direct answer to the question - nothing else.

NOTE CONTENT:
${text}

QUESTION: ${extraOptions.question}

Instructions:
- If asking "who works at X", answer with the person's full name only
- If asking "where does X work", answer with the company/location only  
- If asking "what is X's job", answer with the job title only
- Do NOT add phrases like "Based on", "The note says", "According to"
- Just give the direct answer in 2-5 words

DIRECT ANSWER:`;
      } else if (action === 'generate-title') {
        geminiPrompt = `You are a title expert. Read this text and create a perfect, engaging title.

TEXT:
${text.substring(0, 500)}

Create a title that:
- Is 5-8 words long
- Captures the main topic or theme
- Is specific and descriptive
- Sounds professional and clear
- Has NO quotes, NO punctuation at the end

Return ONLY the title text, nothing else:`;
      }
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: geminiPrompt }]
          }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: action === 'chat' ? 50 : 1000,
          }
        }),
      });

      if (response.ok) {
        const data = await response.json();
        let content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (content && content.trim()) {
          content = content.trim();
          // For chat, extract only first sentence or first line
          if (action === 'chat') {
            content = content.split('\n')[0].split('.')[0].trim();
          }
          console.log('✅ Response from Google Gemini');
          return content;
        }
      }
    } catch (error) {
      console.error('Gemini API error:', error);
    }
  }

  // Try Free AI APIs (no API key required)
  for (const api of FREE_AI_APIS) {
    try {
      const response = await fetch(api.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: api.model,
          messages: [
            { role: 'system', content: promptConfig.system },
            { role: 'user', content: promptConfig.user }
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (response.ok) {
        const data: AIResponse = await response.json();
        const content = data.choices[0]?.message?.content;
        if (content && content.trim()) {
          console.log(`✅ Response from ${api.model}`);
          return content;
        }
      }
    } catch (error) {
      console.error(`${api.model} error:`, error);
      // Try next API
      continue;
    }
  }

  // Try OpenAI API if key is available
  if (OPENAI_API_KEY) {
    try {
      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: promptConfig.system },
            { role: 'user', content: promptConfig.user }
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (response.ok) {
        const data: AIResponse = await response.json();
        return data.choices[0]?.message?.content || '';
      }
    } catch (error) {
      console.error('OpenAI API error:', error);
    }
  }

  // Fallback to Lovable AI Gateway
  if (LOVABLE_API_KEY) {
    try {
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: promptConfig.system },
            { role: 'user', content: promptConfig.user }
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (response.ok) {
        const data: AIResponse = await response.json();
        return data.choices[0]?.message?.content || '';
      }
    } catch (error) {
      console.error('Lovable AI error:', error);
    }
  }

  // Final fallback to backend API
  return '';
}

async function callAI(prompt: string, systemPrompt: string): Promise<string> {
  if (OPENAI_API_KEY) {
    try {
      const response = await fetch(OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (response.ok) {
        const data: AIResponse = await response.json();
        return data.choices[0]?.message?.content || '';
      }
    } catch (error) {
      console.error('OpenAI error:', error);
    }
  }

  if (LOVABLE_API_KEY) {
    try {
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (response.ok) {
        const data: AIResponse = await response.json();
        return data.choices[0]?.message?.content || '';
      }
    } catch (error) {
      console.error('Lovable AI error:', error);
    }
  }

  return '';
}

export async function generateSummary(content: string, mode: 'oneline' | 'short' | 'detailed' | 'bullet' | 'smart' = 'smart'): Promise<string> {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  
  if (!text) return 'No content to summarize';
  
  // Map modes to actions
  const actionMap: Record<string, string> = {
    smart: 'smart-summary',
    oneline: 'smart-summary',
    short: 'summary-short',
    detailed: 'summary-long',
    bullet: 'summary-bullet'
  };
  
  // Try unified OpenAI function
  try {
    const result = await callOpenAI(actionMap[mode], text);
    if (result) return result;
  } catch (err) {
    console.error('OpenAI summary failed:', err);
  }
  
  // Fallback to backend API
  try {
    const response = await fetch('/api/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, mode })
    });
    
    if (!response.ok) throw new Error('API error');
    
    const data = await response.json();
    return data.summary || text;
  } catch (err) {
    console.error('Summary failed:', err);
    // Fallback: extract first few sentences
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
    return sentences.slice(0, 3).join(' ') || text.substring(0, 300) + '...';
  }
}

export async function generateTitle(content: string): Promise<string> {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  
  console.log('📝 Generating title from text (length: ' + text.length + ' chars)');
  
  // METHOD 1: Try Hugging Face API (FREE, NO API KEY NEEDED)
  try {
    console.log('🚀 Trying Hugging Face API...');
    
    const prompt = `Summarize this text into a 4-8 word title. Only output the title, nothing else:\n\n${text.substring(0, 1000)}`;
    
    const response = await fetch('https://api-inference.huggingface.co/models/facebook/bart-large-cnn', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: text.substring(0, 1000),
        parameters: {
          max_length: 15,
          min_length: 5,
          do_sample: false
        }
      })
    });

    if (response.ok) {
      const data = await response.json();
      const title = data[0]?.summary_text || data[0]?.generated_text;
      if (title && title.length > 5) {
        console.log('✅ Hugging Face title:', title);
        return title.trim().replace(/\.$/, '');
      }
    }
  } catch (error) {
    console.log('⚠️ Hugging Face failed:', error);
  }

  // METHOD 2: Try DeepInfra (FREE)
  try {
    console.log('🚀 Trying DeepInfra API...');
    
    const response = await fetch('https://api.deepinfra.com/v1/openai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'meta-llama/Meta-Llama-3-8B-Instruct',
        messages: [
          {
            role: 'user',
            content: `Generate a short 4-8 word title for this text. Only respond with the title:\n\n${text.substring(0, 1500)}`
          }
        ],
        max_tokens: 50,
        temperature: 0.7
      })
    });

    if (response.ok) {
      const data = await response.json();
      const title = data.choices?.[0]?.message?.content?.trim();
      if (title && title.length > 5 && title.length < 100) {
        console.log('✅ DeepInfra title:', title);
        return title.replace(/^["'\`]+|["'\`]+$/g, '').replace(/\.$/, '').trim();
      }
    }
  } catch (error) {
    console.log('⚠️ DeepInfra failed:', error);
  }

  // METHOD 3: Try Together AI (FREE)
  try {
    console.log('🚀 Trying Together AI...');
    
    const response = await fetch('https://api.together.xyz/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'mistralai/Mixtral-8x7B-Instruct-v0.1',
        messages: [
          {
            role: 'user',
            content: `Create a 4-8 word title for: ${text.substring(0, 1500)}`
          }
        ],
        max_tokens: 30,
        temperature: 0.5
      })
    });

    if (response.ok) {
      const data = await response.json();
      const title = data.choices?.[0]?.message?.content?.trim();
      if (title && title.length > 5 && title.length < 100) {
        console.log('✅ Together AI title:', title);
        return title.replace(/^["'\`]+|["'\`]+$/g, '').replace(/\.$/, '').trim();
      }
    }
  } catch (error) {
    console.log('⚠️ Together AI failed:', error);
  }

  // METHOD 4: INTELLIGENT LOCAL FALLBACK (analyzes the paragraph properly)
  console.log('⚠️ Using intelligent local title generation');
  
  // Split into sentences
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  // Find the most important sentence (usually contains key nouns/verbs)
  let importantSentence = sentences[0];
  
  // If first sentence is too short or starts with "My name" or "I am", use second
  if (sentences.length > 1 && (
    importantSentence.length < 30 || 
    /^(my name|i am|hello|hi)/i.test(importantSentence)
  )) {
    importantSentence = sentences[1] || sentences[0];
  }
  
  // Extract key phrases and nouns
  const words = importantSentence
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 3);
  
  // Remove stop words
  const stopWords = ['this', 'that', 'these', 'those', 'with', 'from', 'have', 'been', 'were', 'their', 'about', 'would', 'there', 'could', 'should', 'which', 'where', 'when'];
  const meaningfulWords = words.filter(w => !stopWords.includes(w));
  
  // Take 4-7 most meaningful words and capitalize
  const titleWords = meaningfulWords.slice(0, 7).map(w => 
    w.charAt(0).toUpperCase() + w.slice(1)
  );
  
  const finalTitle = titleWords.join(' ') || 'Untitled Note';
  console.log('✅ Local generated title:', finalTitle);
  
  return finalTitle;
}

export async function rewriteContent(content: string): Promise<string> {
  // Extract text from HTML, preserving line breaks
  const text = content
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
  
  console.log('📝 Rewrite input:', text);
  console.log('📝 Input lines:', text.split('\n').length);
  
  // Use backend API for reliable line-by-line processing
  try {
    const response = await fetch('/api/rewrite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    
    if (!response.ok) throw new Error('API error');
    
    const data = await response.json();
    const result = data.rewritten || text;
    console.log('✅ Rewrite output:', result);
    console.log('✅ Output lines:', result.split('\n').length);
    return result;
  } catch (err) {
    console.error('Backend rewrite failed:', err);
    
    // Try AI as fallback
    try {
      const result = await callOpenAI('rewrite', text);
      if (result && result.trim()) {
        console.log('✅ AI rewrite success');
        return result;
      }
    } catch (aiErr) {
      console.error('AI rewrite also failed:', aiErr);
    }
    
    return text;
  }
}

export async function changeTone(content: string, tone: 'professional' | 'friendly' | 'academic' | 'social' | 'short' | 'long'): Promise<string> {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  
  try {
    const result = await callOpenAI('change-tone', text, { tone });
    if (result) return result;
  } catch (err) {
    console.error('OpenAI tone change failed:', err);
  }
  
  try {
    const response = await fetch('/api/change-tone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, tone })
    });
    
    if (!response.ok) throw new Error('API error');
    
    const data = await response.json();
    return data.modified || text;
  } catch (err) {
    return text;
  }
}

export async function extractKeywords(content: string, type: 'keywords' | 'hashtags' | 'seo' = 'keywords'): Promise<string[]> {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  
  try {
    const result = await callOpenAI('extract-keywords', text, { type });
    if (result) return result.split(',').map(k => k.trim()).filter(Boolean);
  } catch (err) {
    console.error('OpenAI keyword extraction failed:', err);
  }
  
  try {
    const response = await fetch('/api/keywords', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, type })
    });
    
    if (!response.ok) throw new Error('API error');
    
    const data = await response.json();
    return data.keywords || [];
  } catch (err) {
    return [];
  }
}

function extractShortAnswer(fullAnswer: string, question: string): string {
  const lowerQ = question.toLowerCase();
  let answer = fullAnswer.trim();
  
  // Clean up common prefixes
  answer = answer
    .replace(/^(Based on the note[,:]\s*|From the note[,:]\s*|The note (discusses|mentions|states|says)[,:]\s*|According to[,:]\s*)/i, '')
    .replace(/^(My colleague|Another team member|Another)\s+/i, '')
    .trim();
  
  // If answer is already concise (less than 10 words), return it
  if (answer.split(' ').length <= 10) {
    return answer;
  }
  
  // Extract name for "who" questions - look for proper names
  if (lowerQ.includes('who')) {
    // Match full names in format "Name Name" or "Name Name is/works"
    const fullNameMatch = answer.match(/\b([A-Z][a-z]+\s+[A-Z][a-z]+)\b/);
    if (fullNameMatch) {
      return fullNameMatch[1];
    }
    // Match single name
    const singleNameMatch = answer.match(/\b([A-Z][a-z]{2,})\b/);
    if (singleNameMatch) {
      return singleNameMatch[1];
    }
  }
  
  // Extract location/company for "where" questions
  if (lowerQ.includes('where')) {
    const locationMatch = answer.match(/\b(?:in|at)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/i);
    if (locationMatch) return locationMatch[1];
  }
  
  // Return first sentence
  const firstSentence = answer.split(/[.!?]/)[0].trim();
  return firstSentence;
}

export async function chatWithNote(content: string, question: string): Promise<string> {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  
  console.log('💬 chatWithNote called');
  console.log('📝 Text length:', text.length);
  console.log('❓ Question:', question);
  
  // Try AI first
  try {
    console.log('🤖 Trying AI APIs...');
    const result = await callOpenAI('chat', text, { question });
    if (result && result.trim()) {
      const shortAnswer = extractShortAnswer(result, question);
      console.log('🎯 AI Original:', result);
      console.log('✂️ AI Shortened:', shortAnswer);
      return shortAnswer;
    }
  } catch (err) {
    console.error('❌ AI chat failed:', err);
  }
  
  // Try backend API
  try {
    console.log('🌐 Trying backend API at /api/chat...');
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, question })
    });
    
    console.log('📡 Backend response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Backend error:', errorText);
      throw new Error(`Backend error: ${response.status}`);
    }
    
    const data = await response.json();
    console.log('📦 Backend data:', data);
    
    const answer = data.answer || 'I cannot answer that question based on the note content.';
    const shortAnswer = extractShortAnswer(answer, question);
    console.log('✅ Backend answer:', shortAnswer);
    return shortAnswer;
  } catch (err) {
    console.error('❌ Backend API failed:', err);
    console.error('⚠️ Make sure server.js is running on port 3001');
    return 'Error: Backend server not responding. Please start server.js';
  }
}

export async function detectLanguage(content: string): Promise<string> {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 500);
  
  try {
    const response = await fetch('https://libretranslate.de/detect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text })
    });
    
    if (!response.ok) throw new Error('Detection failed');
    
    const data = await response.json();
    if (Array.isArray(data) && data[0]?.language) {
      return data[0].language;
    }
  } catch (err) {
    console.error('Language detection failed:', err);
  }
  
  return 'en';
}

export async function checkPlagiarism(content: string): Promise<{ similarity: number; matches: Array<{ text: string; source: string }> }> {
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  
  try {
    // Use AI to analyze text for common phrases and potential plagiarism
    if (GEMINI_API_KEY) {
      const prompt = `Analyze this text for plagiarism indicators:
      
TEXT:
${text}

Analyze and provide:
1. Estimated similarity percentage (0-100) if this seems like copied content
2. List any overly common phrases or clichés that might indicate copying
3. Assessment of originality

Return ONLY a JSON object in this exact format:
{
  "similarity": <number 0-100>,
  "matches": [{"text": "phrase", "source": "reason"}],
  "assessment": "brief assessment"
}`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 500 }
        })
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (content) {
          try {
            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const result = JSON.parse(jsonMatch[0]);
              console.log('📊 Plagiarism check:', result);
              return {
                similarity: Math.min(100, Math.max(0, result.similarity || 0)),
                matches: result.matches || []
              };
            }
          } catch (e) {
            console.error('Failed to parse plagiarism result:', e);
          }
        }
      }
    }

    // Fallback: Simple heuristic check
    const sentences = text.split(/[.!?]+/).filter(s => s.trim());
    const commonPhrases = [
      'in conclusion', 'in summary', 'it is important to note',
      'throughout history', 'since the beginning of time',
      'in today\'s society', 'it goes without saying'
    ];
    
    let matchCount = 0;
    const matches = [];
    
    for (const phrase of commonPhrases) {
      if (text.toLowerCase().includes(phrase)) {
        matchCount++;
        matches.push({ 
          text: phrase, 
          source: 'Common overused phrase'
        });
      }
    }
    
    // Calculate similarity based on common phrases and sentence structure
    const similarity = Math.min(30, matchCount * 5);
    
    return { 
      similarity, 
      matches: matches.slice(0, 3) 
    };
    
  } catch (err) {
    console.error('Plagiarism check error:', err);
    return { similarity: 0, matches: [] };
  }
}

export async function suggestTags(content: string): Promise<string[]> {
  const systemPrompt = 'You are a helpful assistant that suggests relevant tags.';
  const prompt = `Suggest 3-5 relevant tags for the following text. Return only comma-separated tags:\n\n${content}`;
  
  const response = await callAI(prompt, systemPrompt);
  return response.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 5);
}

export async function extractGlossary(content: string): Promise<Record<string, string>> {
  const systemPrompt = 'You are a helpful assistant that identifies key terms and their definitions.';
  const prompt = `Extract 5-8 key terms from the following text and provide brief definitions. Return as JSON object with term as key and definition as value:\n\n${content}`;
  
  const response = await callAI(prompt, systemPrompt);
  
  try {
    return JSON.parse(response);
  } catch {
    return {};
  }
}

export async function checkGrammar(content: string): Promise<Array<{ found: string; suggestion: string; message: string; rule: string; offset: number; length: number; replacements: string[] }>> {
  // Strip HTML tags for grammar checking
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  
  if (!text) return [];

  try {
    const response = await fetch('/api/grammar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: text,
        language: 'en-US'  // Use English for better spell checking
      })
    });

    if (!response.ok) {
      throw new Error(`Grammar API error: ${response.status}`);
    }

    const data = await response.json();
    return data.suggestions || [];
  } catch (err) {
    console.error('Grammar check failed:', err);
    return [];
  }
}

export async function translateText(content: string, targetLang: string): Promise<string> {
  if (!content || !content.trim()) {
    throw new Error('No content to translate');
  }

  console.log('translateText called with target:', targetLang);

  // Use backend translation API (don't use AI for translation)
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
          texts: [content],
          target: targetLang,
          source: 'auto'
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Translation API error:', errorData);
      throw new Error(errorData.error || `Translation API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('Translation API response:', data);
    return data.translations?.[0] || content;
  } catch (err) {
    console.error('Translation request failed:', err);
    throw err; // Re-throw the error instead of silently returning original content
  }
}


// Translate HTML content while preserving tags/formatting by translating text nodes only.
export async function translateHTML(html: string, targetLang: string): Promise<string> {
  if (!html) return '';

  // Use DOMParser in browser to parse HTML
  const isBrowser = typeof window !== 'undefined' && typeof window.document !== 'undefined';
  let doc: Document | null = null;
  if (isBrowser) {
    const parser = new DOMParser();
    doc = parser.parseFromString(html, 'text/html');
  } else {
    // Non-browser fallback: simple tag-stripping / return plain translated text
    const text = html.replace(/<[^>]+>/g, ' ');
    return translateText(text, targetLang);
  }

  // Collect text nodes
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, null);
  const nodes: Array<{ node: Text; text: string }> = [];
  let n: Node | null;
  while ((n = walker.nextNode())) {
    if (n && n.nodeType === Node.TEXT_NODE && n.nodeValue && n.nodeValue.trim()) {
      nodes.push({ node: n as Text, text: n.nodeValue });
    }
  }

  if (nodes.length === 0) return html;

  // Collect all unique text to translate (deduplicate if same text appears multiple times)
  const uniqueTexts = [...new Set(nodes.map(n => n.text.trim()))];

  try {
    // Call backend API with all texts at once
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
          texts: uniqueTexts,
          target: targetLang,
          source: 'auto'
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Translation API error:', errorData);
      throw new Error(errorData.error || `Translation API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('Translation response:', data);
    const translations = data.translations || [];

    // Create a map of original text -> translated text
    const translationMap = new Map<string, string>();
    uniqueTexts.forEach((text, idx) => {
      translationMap.set(text.trim(), translations[idx] || text);
    });

    // Replace each text node
    nodes.forEach(({ node, text }) => {
      const trimmed = text.trim();
      const translated = translationMap.get(trimmed) || text;
      // Preserve leading/trailing whitespace
      const leading = text.match(/^\s*/)?.[0] || '';
      const trailing = text.match(/\s*$/)?.[0] || '';
      node.nodeValue = leading + translated + trailing;
    });

    return doc.body.innerHTML;
  } catch (err) {
    console.error('Translation failed:', err);
    throw err; // Re-throw the error instead of silently returning original HTML
  }
}

