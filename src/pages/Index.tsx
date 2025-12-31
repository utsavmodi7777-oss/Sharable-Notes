import { useState, useEffect } from 'react';
import { Note, getAllNotes, saveNote, deleteNote as dbDeleteNote } from '@/lib/db';
import { encryptContent, decryptContent } from '@/lib/encryption';
import { NotesList } from '@/components/NotesList';
import { NoteEditor } from '@/components/NoteEditor';
import { IntroAnimation } from '@/components/IntroAnimation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Download, Upload, FileText } from 'lucide-react';
import { useRef } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const Index = () => {
  const [showIntro, setShowIntro] = useState(true);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [lastSaved, setLastSaved] = useState<number | null>(null);

  useEffect(() => {
    loadNotes();
  }, []);

  // Listen for cross-tab sync events
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        bc = new BroadcastChannel('notes_channel');
        bc.onmessage = (ev) => {
          const data = ev.data as any;
          if (!data) return;
          if (data.type === 'note_saved' || data.type === 'note_deleted' || data.type === 'notes_imported') {
            // reload notes to reflect changes from other tabs
            loadNotes();
            // show a small toast to notify user
            if (data.type === 'note_saved') toast.info('Notes updated in another tab');
            if (data.type === 'note_deleted') toast.info('Notes updated in another tab');
            if (data.type === 'notes_imported') toast.info('Notes imported in another tab');
          }
        };
      }
    } catch (e) {
      bc = null;
    }

    return () => {
      try { bc?.close(); } catch {}
    };
  }, []);

  const loadNotes = async () => {
    const allNotes = await getAllNotes();
    setNotes(allNotes);
    if (allNotes.length > 0 && !selectedNote) {
      setSelectedNote(allNotes[0]);
    }
  };

  const createNewNote = async () => {
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: 'Untitled Note',
      content: '',
      tags: [],
      pinned: false,
      encrypted: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      versions: [],
    };

    await saveNote(newNote);
    await loadNotes();
    setSelectedNote(newNote);
    toast.success('New note created');
    setLastSaved(Date.now());
  };

  const handleUpdateNote = async (updatedNote: Note) => {
    // Save version before updating
    if (updatedNote.versions && updatedNote.versions.length >= 3) {
      updatedNote.versions = updatedNote.versions.slice(-2);
    }
    
    if (selectedNote) {
      updatedNote.versions = [
        ...(updatedNote.versions || []),
        { content: selectedNote.content, timestamp: Date.now() }
      ];
    }

    await saveNote(updatedNote);
    await loadNotes();
    setSelectedNote(updatedNote);
    setLastSaved(Date.now());
  };

  const handleDeleteNote = async (id: string) => {
    await dbDeleteNote(id);
    await loadNotes();
    if (selectedNote?.id === id) {
      setSelectedNote(notes[0] || null);
    }
    toast.success('Note deleted');
  };

  const handleTogglePin = async (id: string) => {
    const note = notes.find(n => n.id === id);
    if (note) {
      const updated = { ...note, pinned: !note.pinned };
      await saveNote(updated);
      await loadNotes();
      if (selectedNote?.id === id) {
        setSelectedNote(updated);
      }
    }
  };

  const handleEncrypt = async (noteId: string, password: string) => {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    try {
      const { encrypted, iv, salt } = await encryptContent(note.content, password);
      const updatedNote: Note = {
        ...note,
        content: '[ENCRYPTED]',
        encrypted: true,
        iv,
        salt,
      };

      // Store original encrypted content separately
      const encryptedNote = {
        ...updatedNote,
        encryptedContent: encrypted,
      };

      await saveNote(encryptedNote as any);
      await loadNotes();
      setSelectedNote(updatedNote);
      toast.success('Note encrypted successfully');
    } catch (error) {
      toast.error('Encryption failed');
    }
  };

  const handleDecrypt = async (noteId: string, password: string) => {
    const note = notes.find(n => n.id === noteId);
    if (!note || !note.iv || !note.salt) return;

    try {
      // Get encrypted content from storage
      const storedNote = notes.find(n => n.id === noteId) as any;
      const decrypted = await decryptContent(
        storedNote.encryptedContent,
        password,
        note.iv,
        note.salt
      );

      const updatedNote: Note = {
        ...note,
        content: decrypted,
        encrypted: false,
        iv: undefined,
        salt: undefined,
      };

      await saveNote(updatedNote);
      await loadNotes();
      setSelectedNote(updatedNote);
      toast.success('Note decrypted successfully');
    } catch (error) {
      toast.error('Decryption failed. Incorrect password?');
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(notes, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `notes-${Date.now()}.json`;
    link.click();
    toast.success('Notes exported');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedNotes = JSON.parse(event.target?.result as string);
        for (const note of importedNotes) {
          await saveNote(note);
        }
        await loadNotes();
        toast.success('Notes imported successfully');
      } catch (error) {
        toast.error('Import failed. Invalid file format.');
      }
    };
    reader.readAsText(file);
  };

  const filteredNotes = searchQuery
    ? notes.filter(
        note =>
          note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          note.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : notes;

  if (showIntro) {
    return <IntroAnimation onComplete={() => setShowIntro(false)} />;
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className="w-80 border-r border-border flex flex-col bg-sidebar">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {typeof window !== 'undefined' ? (
                <TitleLogo />
              ) : (
                <FileText className="h-6 w-6 text-primary" />
              )}

              <h1 className="text-xl font-bold">Shareable Notes</h1>
            </div>
            <div className="flex flex-col items-end">
              <Button size="icon" onClick={createNewNote}>
                <Plus className="h-4 w-4" />
              </Button>
              {lastSaved && (
                <span className="text-xs text-muted-foreground mt-1">Saved {new Date(lastSaved).toLocaleTimeString()}</span>
              )}
            </div>
          </div>
          
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex gap-2 mt-3">
            <Button
              size="sm"
              variant="outline"
              onClick={handleExport}
              className="flex-1"
            >
              <Download className="h-3 w-3 mr-2" />
              Export
            </Button>
            <label className="flex-1">
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                asChild
              >
                <span>
                  <Upload className="h-3 w-3 mr-2" />
                  Import
                </span>
              </Button>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <NotesList
          notes={filteredNotes}
          selectedNoteId={selectedNote?.id}
          onSelectNote={setSelectedNote}
          onDeleteNote={handleDeleteNote}
          onTogglePin={handleTogglePin}
        />
      </div>

      {/* Main Editor */}
      <div className="flex-1 flex flex-col">
        {selectedNote ? (
          <NoteEditor
            key={selectedNote.id}
            note={selectedNote}
            onUpdate={handleUpdateNote}
            onEncrypt={handleEncrypt}
            onDecrypt={handleDecrypt}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">No note selected</h2>
              <p className="text-muted-foreground mb-4">
                Create a new note or select one from the sidebar
              </p>
              <Button onClick={createNewNote}>
                <Plus className="h-4 w-4 mr-2" />
                Create Note
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;

// Small TitleLogo component near header: tries to render `/logo.mp4` and falls back to the FileText icon.
function TitleLogo() {
  const [videoAvailable, setVideoAvailable] = useState(true);
  const ref = useRef<HTMLVideoElement | null>(null);

  return (
    <>
      {videoAvailable ? (
        <video
          ref={ref}
          src="/intro.mp4"
          className="h-8 w-8 rounded-md object-cover"
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoAvailable(false)}
        />
      ) : (
        <FileText className="h-6 w-6 text-primary" />
      )}
    </>
  );
}
