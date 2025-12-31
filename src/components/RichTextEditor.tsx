import { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Type } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
}

export function RichTextEditor({ content, onChange, placeholder }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState<'small' | 'normal' | 'large'>('normal');

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content;
    }
  }, [content]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Ctrl/Cmd + B for bold
    if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
      e.preventDefault();
      execCommand('bold');
    }
    // Ctrl/Cmd + I for italic
    if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
      e.preventDefault();
      execCommand('italic');
    }
    // Ctrl/Cmd + U for underline
    if ((e.ctrlKey || e.metaKey) && e.key === 'u') {
      e.preventDefault();
      execCommand('underline');
    }
  };

  const handleFontSize = (size: 'small' | 'normal' | 'large') => {
    setFontSize(size);
    const sizeMap = { small: '3', normal: '4', large: '6' };
    execCommand('fontSize', sizeMap[size]);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap gap-1 p-2 bg-editor-toolbar border-b border-border">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => execCommand('bold')}
          className="h-8 w-8"
          title="Bold (Ctrl+B)"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => execCommand('italic')}
          className="h-8 w-8"
          title="Italic (Ctrl+I)"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => execCommand('underline')}
          className="h-8 w-8"
          title="Underline (Ctrl+U)"
        >
          <Underline className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-8 bg-border mx-1" />
        
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => execCommand('justifyLeft')}
          className="h-8 w-8"
          title="Align Left"
        >
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => execCommand('justifyCenter')}
          className="h-8 w-8"
          title="Align Center"
        >
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => execCommand('justifyRight')}
          className="h-8 w-8"
          title="Align Right"
        >
          <AlignRight className="h-4 w-4" />
        </Button>

        <div className="w-px h-8 bg-border mx-1" />

        <div className="flex gap-1">
          <Button
            type="button"
            variant={fontSize === 'small' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => handleFontSize('small')}
            className="h-8 px-2 text-xs"
          >
            <Type className="h-3 w-3 mr-1" />
            Small
          </Button>
          <Button
            type="button"
            variant={fontSize === 'normal' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => handleFontSize('normal')}
            className="h-8 px-2 text-sm"
          >
            <Type className="h-4 w-4 mr-1" />
            Normal
          </Button>
          <Button
            type="button"
            variant={fontSize === 'large' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => handleFontSize('large')}
            className="h-8 px-2"
          >
            <Type className="h-5 w-5 mr-1" />
            Large
          </Button>
        </div>

        <div className="w-px h-8 bg-border mx-1" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => execCommand('undo')}
          className="h-8 px-2"
        >
          Undo
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => execCommand('redo')}
          className="h-8 px-2"
        >
          Redo
        </Button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex-1 p-6 outline-none overflow-auto bg-editor-bg",
          "prose prose-sm max-w-none",
          "focus:outline-none"
        )}
        data-placeholder={placeholder}
        style={{
          minHeight: '400px',
        }}
      />

      <style>{`
        [contentEditable=true]:empty:before {
          content: attr(data-placeholder);
          color: hsl(var(--muted-foreground));
          pointer-events: none;
        }
      `}</style>
    </div>
  );
}
