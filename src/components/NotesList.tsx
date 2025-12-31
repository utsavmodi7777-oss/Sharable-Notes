import { Note } from '@/lib/db';
import { Pin, Lock, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface NotesListProps {
  notes: Note[];
  selectedNoteId?: string;
  onSelectNote: (note: Note) => void;
  onDeleteNote: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export function NotesList({
  notes,
  selectedNoteId,
  onSelectNote,
  onDeleteNote,
  onTogglePin,
}: NotesListProps) {
  // Sort notes: pinned first, then by updated date
  const sortedNotes = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });

  const getPreviewText = (html: string) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent?.slice(0, 100) || '';
  };

  return (
    <div className="flex flex-col h-full">
      {sortedNotes.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-4 text-muted-foreground text-sm">
          No notes yet. Create one to get started!
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          {sortedNotes.map((note) => (
            <div
              key={note.id}
              className={cn(
                "p-4 border-b border-border cursor-pointer transition-colors hover:bg-secondary/50",
                selectedNoteId === note.id && "bg-secondary"
              )}
              onClick={() => onSelectNote(note)}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {note.pinned && (
                    <Pin className="h-4 w-4 text-accent flex-shrink-0" fill="currentColor" />
                  )}
                  {note.encrypted && (
                    <Lock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <h3 className="font-medium text-sm truncate">
                    {note.title || 'Untitled'}
                  </h3>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePin(note.id);
                    }}
                  >
                    <Pin className={cn("h-3 w-3", note.pinned && "fill-current")} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteNote(note.id);
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              
              <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                {getPreviewText(note.content)}
              </p>
              
              {note.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {note.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs px-1.5 py-0">
                      {tag}
                    </Badge>
                  ))}
                  {note.tags.length > 3 && (
                    <Badge variant="secondary" className="text-xs px-1.5 py-0">
                      +{note.tags.length - 3}
                    </Badge>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
