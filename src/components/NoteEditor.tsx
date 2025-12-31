import { useState, useEffect } from 'react';
import { Note } from '@/lib/db';
import { RichTextEditor } from './RichTextEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Lock, Unlock, Sparkles, Tag, FileText, Languages, X, Mic, Download, MessageSquare, Wand2, Type, Hash, Search, Calculator } from 'lucide-react';
import { generateSummary, suggestTags, checkGrammar, translateHTML, generateTitle, changeTone, extractKeywords, chatWithNote, detectLanguage, checkPlagiarism } from '@/lib/aiClient';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface NoteEditorProps {
  note: Note;
  onUpdate: (note: Note) => void;
  onEncrypt: (noteId: string, password: string) => void;
  onDecrypt: (noteId: string, password: string) => void;
}

export function NoteEditor({ note, onUpdate, onEncrypt, onDecrypt }: NoteEditorProps) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [originalContent, setOriginalContent] = useState(note.content); // Store original content
  const [tags, setTags] = useState<string[]>(note.tags);
  const [newTag, setNewTag] = useState('');
  const [showEncryptDialog, setShowEncryptDialog] = useState(false);
  const [showDecryptDialog, setShowDecryptDialog] = useState(false);
  const [password, setPassword] = useState('');
  const [showGrammarDialog, setShowGrammarDialog] = useState(false);
  const [showTranslateDialog, setShowTranslateDialog] = useState(false);
  const [targetLanguage, setTargetLanguage] = useState('es');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [grammarResults, setGrammarResults] = useState<Array<{ found: string; suggestion: string; message: string; rule: string; offset: number; length: number; replacements: string[] }>>([]);
  const [isReading, setIsReading] = useState(false);
  const [showSummaryDialog, setShowSummaryDialog] = useState(false);
  const [showToneDialog, setShowToneDialog] = useState(false);
  const [showKeywordsDialog, setShowKeywordsDialog] = useState(false);
  const [showChatDialog, setShowChatDialog] = useState(false);
  const [showPlagiarismDialog, setShowPlagiarismDialog] = useState(false);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ q: string; a: string }>>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [summaryResult, setSummaryResult] = useState('');
  const [keywordsResult, setKeywordsResult] = useState<string[]>([]);
  const [plagiarismResult, setPlagiarismResult] = useState<{ similarity: number; matches: Array<{ text: string; source: string }> } | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string>('');


  // const [wordCount, setWordCount] = useState(0);
  // const [characterCount, setCharacterCount] = useState(0);
  // const [showWordCountDialog, setShowWordCountDialog] = useState(false);

  const languages = [
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'zh', name: 'Chinese (Simplified)' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'ar', name: 'Arabic' },
    { code: 'hi', name: 'Hindi' },
    { code: 'tr', name: 'Turkish' },
    { code: 'ru', name: 'Russian' },
    { code: 'pl', name: 'Polish' },
    { code: 'nl', name: 'Dutch' },
    { code: 'sv', name: 'Swedish' },
    { code: 'vi', name: 'Vietnamese' },
    { code: 'th', name: 'Thai' },
  ];

  const handleTranslate = async (langCode: string) => {
    setTargetLanguage(langCode);
    setShowTranslateDialog(false);
    setIsTranslating(true);
    try {
      // Always translate from the original content to prevent chained translations
      console.log('Starting translation to:', langCode);
      console.log('Original content:', originalContent);
      const translated = await translateHTML(originalContent, langCode);
      console.log('Translated content:', translated);
      setContent(translated);
      const langName = languages.find(l => l.code === langCode)?.name || langCode;
      toast.success(`Note translated to ${langName}!`);
    } catch (err) {
      console.error('Translation error:', err);
      toast.error(`Translation failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsTranslating(false);
    }
  };

  useEffect(() => {
    setTitle(note.title);
    setContent(note.content);
    setOriginalContent(note.content); // Reset original content when note changes
    setTags(note.tags);
  }, [note.id]);

  const handleUpdate = () => {
    onUpdate({
      ...note,
      title,
      content,
      tags,
      updatedAt: Date.now(),
    });
  };

  useEffect(() => {
    const debounce = setTimeout(handleUpdate, 500);
    return () => clearTimeout(debounce);
  }, [title, content, tags]);

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleGenerateSummary = async () => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    try {
      const summary = await generateSummary(content, 'smart');
      setContent(summary);
      setOriginalContent(summary);
      toast.success('Smart summary generated and replaced content!');
    } catch (error) {
      toast.error('Failed to generate summary');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSuggestTags = async () => {
    if (!content.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    try {
      const suggestedTags = await suggestTags(content);
      const newTags = suggestedTags.filter(tag => !tags.includes(tag));
      if (newTags.length > 0) {
        setTags([...tags, ...newTags]);
        toast.success(`Added ${newTags.length} new tags`);
      } else {
        toast.info('No new tags to suggest');
      }
    } catch (error) {
      toast.error('Failed to suggest tags');
    } finally {
      setIsGenerating(false);
    }
  };

  const stripHtml = (html: string) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  };

  const handleCheckGrammar = async () => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    setShowGrammarDialog(true);
    try {
      const results = await checkGrammar(content);
      setGrammarResults(results || []);
      if (!results || results.length === 0) {
        toast.success('No grammar issues found');
      } else {
        toast.success(`Found ${results.length} issues`);
      }
    } catch (error) {
      toast.error('Grammar check failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyGrammarSuggestion = (index: number, replacement: string) => {
    const result = grammarResults[index];
    if (!result) return;

    // Get plain text version
    const plainText = stripHtml(content || '');
    
    // Apply the replacement in plain text
    const before = plainText.substring(0, result.offset);
    const after = plainText.substring(result.offset + result.length);
    const newText = before + replacement + after;
    
    // Update content (this will be plain text, but that's ok for grammar fixes)
    setContent(newText);
    setOriginalContent(newText);
    
    // Remove this suggestion from the list
    const newResults = grammarResults.filter((_, i) => i !== index);
    setGrammarResults(newResults);
    
    toast.success('Suggestion applied');
    
    if (newResults.length === 0) {
      setTimeout(() => setShowGrammarDialog(false), 500);
    }
  };

  const handleClearAllGrammar = () => {
    setGrammarResults([]);
  };

  const handleGenerateSummaryAdvanced = async (mode: 'oneline' | 'short' | 'detailed' | 'bullet' | 'smart') => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    try {
      const summary = await generateSummary(content, mode);
      setSummaryResult(summary);
      const modeNames = {
        smart: 'Smart summary',
        oneline: '1-line summary',
        short: 'Short summary',
        detailed: 'Detailed summary',
        bullet: 'Bullet point summary'
      };
      toast.success(`${modeNames[mode]} generated!`);
    } catch (error) {
      toast.error('Failed to generate summary');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateTitle = async () => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    try {
      const newTitle = await generateTitle(content);
      setTitle(newTitle);
      toast.success('Title generated!');
    } catch (error) {
      toast.error('Failed to generate title');
    } finally {
      setIsGenerating(false);
    }
  };



  const handleChangeTone = async (tone: 'professional' | 'friendly' | 'academic' | 'social' | 'short' | 'long') => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    setShowToneDialog(false);
    try {
      const newContent = await changeTone(content, tone);
      setContent(newContent);
      setOriginalContent(newContent);
      toast.success(`Tone changed to ${tone}!`);
    } catch (error) {
      toast.error('Failed to change tone');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExtractKeywords = async (type: 'keywords' | 'hashtags' | 'seo') => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    try {
      const keywords = await extractKeywords(content, type);
      setKeywordsResult(keywords);
      toast.success(`${type} extracted!`);
    } catch (error) {
      toast.error('Failed to extract keywords');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleChatSubmit = async () => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    if (!chatQuestion.trim()) {
      toast.error('Enter a question');
      return;
    }

    setIsGenerating(true);
    try {
      console.log('🔍 Chat Question:', chatQuestion);
      console.log('📝 Note Content:', plainText.substring(0, 200));
      
      const answer = await chatWithNote(content, chatQuestion);
      
      console.log('💬 Chat Answer:', answer);
      
      if (answer && answer !== 'Error generating response.') {
        setChatHistory([...chatHistory, { q: chatQuestion, a: answer }]);
        setChatQuestion('');
        toast.success('Answer generated!');
      } else {
        setChatHistory([...chatHistory, { q: chatQuestion, a: 'Could not find answer in note. Please rephrase your question.' }]);
        setChatQuestion('');
        toast.warning('Check if your note contains the information asked');
      }
    } catch (error) {
      console.error('❌ Chat error:', error);
      setChatHistory([...chatHistory, { q: chatQuestion, a: 'Error: Backend server may not be running. Make sure server.js is started on port 3001.' }]);
      setChatQuestion('');
      toast.error('Server connection failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDetectLanguage = async () => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    try {
      const lang = await detectLanguage(content);
      setDetectedLanguage(lang);
      toast.success(`Language detected: ${lang.toUpperCase()}`);
    } catch (error) {
      toast.error('Failed to detect language');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCheckPlagiarism = async () => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    setIsGenerating(true);
    setShowPlagiarismDialog(true);
    try {
      const result = await checkPlagiarism(content);
      setPlagiarismResult(result);
      if (result.similarity === 0) {
        toast.success('No plagiarism detected!');
      } else {
        toast.warning(`${result.similarity}% similarity found`);
      }
    } catch (error) {
      toast.error('Failed to check plagiarism');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Speech recognition not supported in this browser');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
      toast.info('Listening... Speak now');
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setContent((prev) => prev + ' ' + transcript);
      setOriginalContent((prev) => prev + ' ' + transcript);
      toast.success('Voice input added!');
    };

    recognition.onerror = (event: any) => {
      toast.error('Voice recognition error: ' + event.error);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  const handleExportPDF = async () => {
    const plainText = stripHtml(content || '');
    if (!plainText.trim()) {
      toast.error('Write some content first');
      return;
    }

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // Add title
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(title || 'Untitled Note', 20, 20);
      
      // Add tags
      if (tags.length > 0) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text(`Tags: ${tags.join(', ')}`, 20, 30);
      }
      
      // Add content
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize(plainText, 170);
      doc.text(lines, 20, tags.length > 0 ? 40 : 30);
      
      // Save PDF
      doc.save(`${title || 'note'}.pdf`);
      toast.success('PDF exported!');
    } catch (error) {
      toast.error('Failed to export PDF');
    }
  };

  const handleReadNote = () => {
    if (isReading) {
      window.speechSynthesis.cancel();
      setIsReading(false);
      return;
    }

    const text = stripHtml(content || '');
    if (!text.trim()) {
      toast.error('Nothing to read');
      return;
    }

    const utter = new SpeechSynthesisUtterance(text);
    utter.onend = () => setIsReading(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setIsReading(true);
  };

  const handleEncryptSubmit = () => {
    if (password.length < 4) {
      toast.error('Password must be at least 4 characters');
      return;
    }
    onEncrypt(note.id, password);
    setPassword('');
    setShowEncryptDialog(false);
  };

  const handleDecryptSubmit = () => {
    onDecrypt(note.id, password);
    setPassword('');
    setShowDecryptDialog(false);
  };

 
  
  // const handleWordCount = () => {
  //   // Step 1: Convert HTML content to plain text
  //   const plainText = stripHtml(content || '');
  //   
  //   // Step 2: Validate content exists
  //   if (!plainText.trim()) {
  //     toast.error('Write some content first');
  //     return;
  //   }
  //
  //   // Step 3: Calculate word count
  //   // split(/\s+/) splits by any whitespace (spaces, tabs, newlines)
  //   // filter(w => w.length > 0) removes empty strings
  //   const words = plainText.trim().split(/\s+/).filter(w => w.length > 0);
  //   const wordTotal = words.length;
  //   
  //   // Step 4: Calculate character count (including spaces)
  //   const charTotal = plainText.length;
  //   
  //   // Step 5: Calculate character count without spaces
  //   const charNoSpaces = plainText.replace(/\s/g, '').length;
  //   
  //   // Step 6: Update state variables to trigger UI re-render
  //   setWordCount(wordTotal);
  //   setCharacterCount(charTotal);
  //   
  //   // Step 7: Open the dialog popup
  //   setShowWordCountDialog(true);
  //   
  //   // Step 8: Show success notification
  //   toast.success(`Found ${wordTotal} words and ${charTotal} characters`);
  // };

  if (note.encrypted && note.content === '[ENCRYPTED]') {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8">
        <Lock className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">This note is encrypted</h2>
        <p className="text-muted-foreground mb-4">Enter password to view</p>
        <Button onClick={() => setShowDecryptDialog(true)}>
          <Unlock className="h-4 w-4 mr-2" />
          Decrypt Note
        </Button>

        <Dialog open={showDecryptDialog} onOpenChange={setShowDecryptDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Decrypt Note</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <Label htmlFor="decrypt-password">Password</Label>
              <Input
                id="decrypt-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleDecryptSubmit()}
                placeholder="Enter password"
                className="mt-2"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDecryptDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleDecryptSubmit}>Decrypt</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col gap-4 p-4 border-b border-border">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title..."
          className="text-lg font-semibold border-0 focus-visible:ring-0 px-0"
        />

        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1">
              {tag}
              <button
                onClick={() => handleRemoveTag(tag)}
                className="hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <div className="flex gap-2">
            <Input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
              placeholder="Add tag..."
              className="h-7 w-24 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button 
              size="sm" 
              variant="default" 
              onClick={handleGenerateSummary} 
              disabled={isGenerating}
              className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {isGenerating ? 'Generating...' : 'Smart Summary'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowSummaryDialog(true)} disabled={isGenerating}>
              <FileText className="h-4 w-4 mr-2" />
              More Summaries
            </Button>
            <Button size="sm" variant="outline" onClick={handleGenerateTitle} disabled={isGenerating}>
              <Type className="h-4 w-4 mr-2" />
              Generate Title
            </Button>
            <Button size="sm" variant="outline" onClick={handleSuggestTags} disabled={isGenerating}>
              <Tag className="h-4 w-4 mr-2" />
              Suggest Tags
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowKeywordsDialog(true)} disabled={isGenerating}>
              <Hash className="h-4 w-4 mr-2" />
              Keywords
            </Button>
           
            <Button size="sm" variant="outline" onClick={handleCheckGrammar} disabled={isGenerating}>
              Grammar
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowToneDialog(true)} disabled={isGenerating}>
              <Wand2 className="h-4 w-4 mr-2" />
              Change Tone
            </Button>

          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowChatDialog(true)} disabled={isGenerating}>
              <MessageSquare className="h-4 w-4 mr-2" />
              Chat with Note
            </Button>
            <Button size="sm" variant="outline" onClick={handleReadNote} disabled={isTranslating}>
              {isReading ? 'Stop' : 'Read Note'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowTranslateDialog(true)} disabled={isTranslating}>
              <Languages className="h-4 w-4 mr-2" />
              Translate
            </Button>
            <Button size="sm" variant="outline" onClick={handleDetectLanguage} disabled={isGenerating}>
              Detect Language
            </Button>
            <Button size="sm" variant="outline" onClick={handleCheckPlagiarism} disabled={isGenerating}>
              <Search className="h-4 w-4 mr-2" />
              Plagiarism
            </Button>
            <Button size="sm" variant="outline" onClick={handleVoiceInput} disabled={isRecording}>
              <Mic className={`h-4 w-4 mr-2 ${isRecording ? 'text-red-500' : ''}`} />
              {isRecording ? 'Recording...' : 'Voice Input'}
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportPDF}>
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </Button>
            <Button size="sm" variant={note.encrypted ? "default" : "outline"} onClick={() => note.encrypted ? setShowDecryptDialog(true) : setShowEncryptDialog(true)}>
              {note.encrypted ? <Lock className="h-4 w-4 mr-2" /> : <Unlock className="h-4 w-4 mr-2" />}
              {note.encrypted ? 'Encrypted' : 'Encrypt'}
            </Button>

           
          
            {/* <Button 
              size="sm" 
              variant="outline" 
              onClick={handleWordCount}
            >
              <Calculator className="h-4 w-4 mr-2" />
              Word Count
            </Button> */}
          </div>
        </div>
      </div>

      <RichTextEditor
        content={content}
        onChange={(newContent) => {
          setContent(newContent);
          // If user manually edits after translation, update original content
          if (!isTranslating) {
            setOriginalContent(newContent);
          }
        }}
        placeholder="Start writing your note..."
      />

      <Dialog open={showEncryptDialog} onOpenChange={setShowEncryptDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Encrypt Note</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="encrypt-password">Password</Label>
            <Input
              id="encrypt-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleEncryptSubmit()}
              placeholder="Enter password (min 4 characters)"
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEncryptDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEncryptSubmit}>Encrypt</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showTranslateDialog} onOpenChange={setShowTranslateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Translate Note</DialogTitle>
            <p className="text-sm text-muted-foreground mt-2">Select a language to translate your note</p>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-3 py-4 max-h-96 overflow-y-auto">
            {languages.map((lang) => (
              <Button
                key={lang.code}
                variant={targetLanguage === lang.code ? "default" : "outline"}
                className="h-auto py-3 px-2 flex flex-col items-center justify-center"
                onClick={() => handleTranslate(lang.code)}
              >
                <div className="text-xs font-semibold text-muted-foreground mb-1">
                  {lang.code.toUpperCase()}
                </div>
                <div className="text-sm font-medium">{lang.name}</div>
              </Button>
            ))}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTranslateDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showGrammarDialog} onOpenChange={setShowGrammarDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Grammar & Spelling Check</DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Run a grammar and spelling check using LanguageTool
            </p>
          </DialogHeader>

          <div className="flex gap-2 py-2">
            <Button 
              size="sm" 
              onClick={handleCheckGrammar} 
              disabled={isGenerating}
            >
              {isGenerating ? 'Checking...' : 'Run Check'}
            </Button>
            <Button 
              size="sm" 
              variant="ghost" 
              onClick={handleClearAllGrammar}
              disabled={grammarResults.length === 0}
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          </div>

          <div className="py-2">
            {isGenerating && grammarResults.length === 0 ? (
              <p className="text-sm text-muted-foreground">Checking grammar...</p>
            ) : grammarResults.length === 0 ? (
              <p className="text-sm text-muted-foreground">No suggestions found. Your text looks good!</p>
            ) : (
              <div className="flex flex-col gap-3 max-h-96 overflow-auto">
                {grammarResults.map((r, i) => (
                  <div key={i} className="p-3 border rounded-lg bg-muted/30">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 space-y-2">
                        <div>
                          <span className="text-sm font-medium">Found: </span>
                          <span className="text-sm text-red-600 dark:text-red-400">"{r.found}"</span>
                        </div>
                        <div>
                          <span className="text-sm font-medium">Suggestion: </span>
                          <span className="text-sm text-green-600 dark:text-green-400">{r.suggestion || r.replacements[0]}</span>
                        </div>
                        {r.message && (
                          <div className="text-xs text-muted-foreground">
                            Rule: {r.message}
                          </div>
                        )}
                        {r.replacements && r.replacements.length > 1 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {r.replacements.slice(0, 3).map((rep, idx) => (
                              <Badge 
                                key={idx} 
                                variant="outline" 
                                className="text-xs cursor-pointer hover:bg-primary hover:text-primary-foreground"
                                onClick={() => handleApplyGrammarSuggestion(i, rep)}
                              >
                                {rep}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          onClick={() => handleApplyGrammarSuggestion(i, r.suggestion || r.replacements[0])}
                        >
                          Apply
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => {
                            const newResults = grammarResults.filter((_, idx) => idx !== i);
                            setGrammarResults(newResults);
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGrammarDialog(false)}>
              Close
            </Button>
            {grammarResults.length > 0 && (
              <Button onClick={() => {
                grammarResults.forEach((r, i) => {
                  handleApplyGrammarSuggestion(i, r.suggestion || r.replacements[0]);
                });
              }}>
                Apply All
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showSummaryDialog} onOpenChange={setShowSummaryDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>AI Summary</DialogTitle>
            <p className="text-sm text-muted-foreground">Generate intelligent summaries that adapt to your content</p>
          </DialogHeader>
          <div className="flex flex-wrap gap-2 py-3">
            <Button 
              size="sm" 
              variant="default"
              onClick={() => handleGenerateSummaryAdvanced('smart')} 
              disabled={isGenerating}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {isGenerating ? 'Generating...' : 'Smart Summary'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleGenerateSummaryAdvanced('oneline')} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : '1-Line'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleGenerateSummaryAdvanced('short')} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Short'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleGenerateSummaryAdvanced('detailed')} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Detailed'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleGenerateSummaryAdvanced('bullet')} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Bullet Points'}
            </Button>
          </div>
          {isGenerating && !summaryResult && (
            <div className="p-4 border rounded-lg bg-muted/30 animate-pulse">
              <p className="text-sm text-muted-foreground">Analyzing your content and generating intelligent summary...</p>
            </div>
          )}
          {summaryResult && (
            <div className="p-4 border rounded-lg bg-muted/30">
              <p className="text-sm whitespace-pre-wrap">{summaryResult}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowSummaryDialog(false);
              setSummaryResult('');
            }}>
              Close
            </Button>
            {summaryResult && (
              <Button onClick={() => {
                setContent(summaryResult);
                setOriginalContent(summaryResult);
                setShowSummaryDialog(false);
                setSummaryResult('');
                toast.success('Summary replaced note content');
              }}>
                Replace Content
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showToneDialog} onOpenChange={setShowToneDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Tone</DialogTitle>
            <p className="text-sm text-muted-foreground">Select a tone to rewrite your note</p>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-3">
            <Button variant="outline" onClick={() => handleChangeTone('professional')}>Professional</Button>
            <Button variant="outline" onClick={() => handleChangeTone('friendly')}>Friendly</Button>
            <Button variant="outline" onClick={() => handleChangeTone('academic')}>Academic</Button>
            <Button variant="outline" onClick={() => handleChangeTone('social')}>Social Media</Button>
            <Button variant="outline" onClick={() => handleChangeTone('short')}>Make Shorter</Button>
            <Button variant="outline" onClick={() => handleChangeTone('long')}>Make Longer</Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowToneDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showKeywordsDialog} onOpenChange={setShowKeywordsDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Extract Keywords</DialogTitle>
            <p className="text-sm text-muted-foreground">Generate keywords, hashtags, or SEO tags</p>
          </DialogHeader>
          <div className="flex flex-wrap gap-2 py-3">
            <Button size="sm" onClick={() => handleExtractKeywords('keywords')} disabled={isGenerating}>
              Keywords
            </Button>
            <Button size="sm" onClick={() => handleExtractKeywords('hashtags')} disabled={isGenerating}>
              Hashtags
            </Button>
            <Button size="sm" onClick={() => handleExtractKeywords('seo')} disabled={isGenerating}>
              SEO Tags
            </Button>
          </div>
          {keywordsResult.length > 0 && (
            <div className="flex flex-wrap gap-2 p-4 border rounded-lg bg-muted/30">
              {keywordsResult.map((kw, i) => (
                <Badge key={i} variant="secondary">{kw}</Badge>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowKeywordsDialog(false)}>Close</Button>
            {keywordsResult.length > 0 && (
              <Button onClick={() => {
                const newTags = keywordsResult.filter(kw => !tags.includes(kw.replace('#', '')));
                setTags([...tags, ...newTags.map(t => t.replace('#', ''))]);
                toast.success('Keywords added as tags!');
              }}>
                Add as Tags
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showChatDialog} onOpenChange={setShowChatDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Chat with Note</DialogTitle>
            <p className="text-sm text-muted-foreground">Ask questions about your note content</p>
          </DialogHeader>

          {/* Show note content being analyzed */}
          {chatHistory.length === 0 && (
            <div className="mb-2">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">📄 Your Note Content:</p>
                <div className="p-2 bg-white dark:bg-gray-800 rounded max-h-32 overflow-y-auto">
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                    {stripHtml(content || '').substring(0, 300)}
                    {stripHtml(content || '').length > 300 && '...'}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 py-3 max-h-96 overflow-y-auto">
            {chatHistory.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-medium">💡 Example Questions You Can Ask:</p>
                <div className="space-y-2">
                  <div className="p-3 bg-muted/30 rounded-lg border-l-4 border-primary">
                    <p className="text-xs font-semibold mb-1">WHO Questions:</p>
                    <p className="text-xs text-muted-foreground">• "Who is mentioned in this note?"</p>
                    <p className="text-xs text-muted-foreground">• "Who works at Google?"</p>
                    <p className="text-xs text-muted-foreground">• "Who is the author?"</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg border-l-4 border-green-500">
                    <p className="text-xs font-semibold mb-1">WHERE Questions:</p>
                    <p className="text-xs text-muted-foreground">• "Where does this take place?"</p>
                    <p className="text-xs text-muted-foreground">• "Where is the office located?"</p>
                    <p className="text-xs text-muted-foreground">• "Where did they meet?"</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg border-l-4 border-yellow-500">
                    <p className="text-xs font-semibold mb-1">WHAT Questions:</p>
                    <p className="text-xs text-muted-foreground">• "What is the main topic?"</p>
                    <p className="text-xs text-muted-foreground">• "What is their role?"</p>
                    <p className="text-xs text-muted-foreground">• "What happened?"</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg border-l-4 border-purple-500">
                    <p className="text-xs font-semibold mb-1">WHEN Questions:</p>
                    <p className="text-xs text-muted-foreground">• "When did this happen?"</p>
                    <p className="text-xs text-muted-foreground">• "When is the deadline?"</p>
                    <p className="text-xs text-muted-foreground">• "When was it written?"</p>
                  </div>
                </div>
                <div className="p-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-xs text-yellow-700 dark:text-yellow-400">
                    <strong>📝 Sample Note:</strong><br/>
                    "My name is Dhruv Patel and I work at Google in Mumbai. I am a software engineer working on AI projects. The office is located in Bandra."
                  </p>
                  <div className="mt-2 space-y-1">
                    <p className="text-xs text-green-700 dark:text-green-400">✓ "Who works at Google?" → <strong>Dhruv Patel</strong></p>
                    <p className="text-xs text-green-700 dark:text-green-400">✓ "Where is the office?" → <strong>Mumbai</strong> or <strong>Bandra</strong></p>
                    <p className="text-xs text-green-700 dark:text-green-400">✓ "What is his role?" → <strong>Software engineer</strong></p>
                  </div>
                </div>
              </div>
            ) : (
              chatHistory.map((chat, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <p className="text-sm font-medium">Q: {chat.q}</p>
                  </div>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <p className="text-sm whitespace-pre-wrap">A: {chat.a}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="flex gap-2">
            <Input
              value={chatQuestion}
              onChange={(e) => setChatQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleChatSubmit()}
              placeholder="Ask a question..."
              disabled={isGenerating}
            />
            <Button onClick={handleChatSubmit} disabled={isGenerating || !chatQuestion.trim()}>
              Send
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowChatDialog(false);
              setChatHistory([]);
            }}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showPlagiarismDialog} onOpenChange={setShowPlagiarismDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Plagiarism Check Results</DialogTitle>
            <p className="text-sm text-muted-foreground">Content similarity analysis</p>
          </DialogHeader>
          {isGenerating && !plagiarismResult ? (
            <div className="py-4">
              <p className="text-sm text-muted-foreground mb-2">Analyzing your content...</p>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div className="bg-primary h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
              </div>
            </div>
          ) : plagiarismResult ? (
            <div className="py-4 space-y-4">
              {/* Similarity Score */}
              <div className="flex items-center gap-4 p-4 border rounded-lg bg-gradient-to-r from-muted/30 to-muted/10">
                <div className="flex flex-col items-center">
                  <div className={`text-4xl font-bold ${
                    plagiarismResult.similarity === 0 ? 'text-green-600 dark:text-green-400' :
                    plagiarismResult.similarity < 30 ? 'text-yellow-600 dark:text-yellow-400' :
                    'text-red-600 dark:text-red-400'
                  }`}>
                    {plagiarismResult.similarity}%
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">similarity</div>
                </div>
                <div className="flex-1">
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                    <div 
                      className={`h-3 rounded-full transition-all ${
                        plagiarismResult.similarity === 0 ? 'bg-green-500' :
                        plagiarismResult.similarity < 30 ? 'bg-yellow-500' :
                        'bg-red-500'
                      }`}
                      style={{ width: `${Math.max(5, plagiarismResult.similarity)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {plagiarismResult.similarity === 0 ? '✓ Original content' :
                     plagiarismResult.similarity < 30 ? '⚠ Low similarity' :
                     plagiarismResult.similarity < 60 ? '⚠ Moderate similarity' :
                     '⚠ High similarity'}
                  </p>
                </div>
              </div>

              {/* Results Section */}
              {plagiarismResult.similarity === 0 ? (
                <>
                  {/* Show analyzed text for 0% */}
                  <div className="border-b pb-4">
                    <p className="text-sm font-semibold mb-2">📄 Analyzed Text:</p>
                    <div className="p-4 bg-muted/30 rounded-lg max-h-48 overflow-y-auto border-l-4 border-green-500">
                      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                        {stripHtml(content || '')}
                      </p>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <p className="text-xs text-muted-foreground">
                        {stripHtml(content || '').split(/\s+/).filter(w => w.length > 0).length} words • {stripHtml(content || '').length} characters
                      </p>
                    </div>
                  </div>
                  
                  {/* Success message */}
                  <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-2xl">✓</span>
                      <p className="text-sm font-semibold text-green-700 dark:text-green-400">No Plagiarism Detected!</p>
                    </div>
                    <p className="text-sm text-green-600 dark:text-green-500">
                      Your content appears to be original. No common phrases or copied content found.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  {/* Show analyzed text for plagiarism detected */}
                  <div className="border-b pb-4">
                    <p className="text-sm font-semibold mb-2">📄 Analyzed Text:</p>
                    <div className="p-4 bg-muted/30 rounded-lg max-h-48 overflow-y-auto border-l-4 border-red-500">
                      <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
                        {stripHtml(content || '')}
                      </p>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <p className="text-xs text-muted-foreground">
                        {stripHtml(content || '').split(/\s+/).filter(w => w.length > 0).length} words • {stripHtml(content || '').length} characters
                      </p>
                      <p className="text-xs text-red-600 dark:text-red-400">
                        ↑ Problematic phrases found in this text
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold mb-3 flex items-center gap-2">
                      🔍 Problematic Phrases Detected:
                      <span className="text-xs font-normal text-muted-foreground">
                        ({plagiarismResult.matches.length} {plagiarismResult.matches.length === 1 ? 'issue' : 'issues'})
                      </span>
                    </p>
                    
                    {/* Show which parts of the text are problematic */}
                    <div className="mb-4 p-4 bg-red-50 dark:bg-red-950/10 border border-red-200 dark:border-red-800 rounded-lg">
                      <p className="text-xs font-semibold text-red-700 dark:text-red-400 mb-2">
                        ⚠️ These phrases from your text contributed to the {plagiarismResult.similarity}% plagiarism score:
                      </p>
                      <div className="space-y-2">
                        {plagiarismResult.matches.map((match, i) => (
                          <div key={i} className="flex items-start gap-2">
                            <span className="text-xs font-bold text-red-600 dark:text-red-400 mt-0.5">•</span>
                            <span className="text-sm text-red-900 dark:text-red-200 font-medium">"{match.text}"</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-sm font-semibold mb-3">📋 Detailed Analysis:</p>
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {plagiarismResult.matches.map((match, i) => (
                        <div key={i} className="p-4 border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20 rounded-r-lg">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                              📌 Issue #{i + 1} of {plagiarismResult.matches.length}
                            </p>
                            <span className="text-xs bg-yellow-200 dark:bg-yellow-900 text-yellow-900 dark:text-yellow-200 px-2 py-0.5 rounded-full font-medium">
                              Found in your text
                            </span>
                          </div>
                          <div className="bg-white dark:bg-gray-800 p-3 rounded mb-3 border-l-2 border-red-400">
                            <p className="text-xs text-muted-foreground mb-1">Problematic phrase:</p>
                            <p className="text-sm font-medium italic text-red-700 dark:text-red-300">"{match.text}"</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">
                              <span className="font-semibold">Why flagged:</span> {match.source}
                            </p>
                            <p className="text-xs text-green-700 dark:text-green-400">
                              💡 <span className="font-semibold">Suggestion:</span> Rephrase this section using your own words to improve originality.
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                      <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
                        💡 <strong>How to fix:</strong> The highlighted phrases above are too common or generic. 
                        Rewrite them using your own unique expressions to reduce the plagiarism score. 
                        Each phrase you rephrase will lower the overall percentage.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPlagiarismDialog(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

     
      {/* <Dialog open={showWordCountDialog} onOpenChange={setShowWordCountDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Word & Character Count</DialogTitle>
          </DialogHeader>
          
          <div className="py-4 space-y-4">
            
            <div className="flex justify-between items-center p-4 border rounded-lg bg-muted/30">
              <span className="text-lg font-medium">Words:</span>
              <span className="text-2xl font-bold text-primary">{wordCount}</span>
            </div>
            
            <div className="flex justify-between items-center p-4 border rounded-lg bg-muted/30">
              <span className="text-lg font-medium">Characters:</span>
              <span className="text-2xl font-bold text-primary">{characterCount}</span>
            </div>
            
            <div className="flex justify-between items-center p-4 border rounded-lg bg-muted/30">
              <span className="text-lg font-medium">Characters (no spaces):</span>
              <span className="text-2xl font-bold text-primary">
                {content ? stripHtml(content).replace(/\s/g, '').length : 0}
              </span>
            </div>
            
            <div className="text-sm text-muted-foreground space-y-2 p-4 border rounded-lg bg-muted/10">
              <p className="flex justify-between">
                <span>Average word length:</span>
                <span className="font-medium">
                  {wordCount > 0 ? (characterCount / wordCount).toFixed(1) : 0} characters
                </span>
              </p>
              <p className="flex justify-between">
                <span>Estimated reading time:</span>
                <span className="font-medium">
                  {Math.ceil(wordCount / 200)} {Math.ceil(wordCount / 200) === 1 ? 'minute' : 'minutes'}
                </span>
              </p>
              <p className="flex justify-between">
                <span>Estimated speaking time:</span>
                <span className="font-medium">
                  {Math.ceil(wordCount / 150)} {Math.ceil(wordCount / 150) === 1 ? 'minute' : 'minutes'}
                </span>
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowWordCountDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog> */}
    </div>
  );
}
