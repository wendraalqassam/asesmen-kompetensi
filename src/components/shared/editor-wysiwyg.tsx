"use client";

import { useEffect } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, List, ListOrdered } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

/** Editor teks kaya generik (Tiptap) — dipakai fitur mana pun yang butuh
 * input freetext berformat, bukan cuma penilaian asesor. */
export function EditorWysiwyg({ value, onChange, disabled, placeholder }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
      }),
    ],
    content: value,
    editable: !disabled,
    immediatelyRender: false, // wajib utk Next.js (hindari mismatch SSR)
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: cn(
          "min-h-24 px-3 py-2 text-sm focus:outline-none",
          "[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_p]:mb-2 last:[&_p]:mb-0",
        ),
        ...(placeholder ? { "data-placeholder": placeholder } : {}),
      },
    },
  });

  // Sinkronkan bila `value` berubah dari luar (mis. form direset) tanpa memicu loop.
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya perlu reaksi saat `value` luar berubah
  }, [value]);

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  if (!editor) return null;

  return (
    <div className={cn("rounded-md border", disabled && "opacity-60")}>
      <div className="flex items-center gap-1 border-b p-1">
        <TombolFormat editor={editor} nama="bold" disabled={disabled} aksi={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="size-4" />
        </TombolFormat>
        <TombolFormat editor={editor} nama="italic" disabled={disabled} aksi={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="size-4" />
        </TombolFormat>
        <TombolFormat editor={editor} nama="bulletList" disabled={disabled} aksi={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="size-4" />
        </TombolFormat>
        <TombolFormat editor={editor} nama="orderedList" disabled={disabled} aksi={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="size-4" />
        </TombolFormat>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

function TombolFormat({
  editor,
  nama,
  aksi,
  disabled,
  children,
}: {
  editor: Editor;
  nama: string;
  aksi: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("size-7", editor.isActive(nama) && "bg-muted text-foreground")}
      onClick={aksi}
      disabled={disabled}
    >
      {children}
    </Button>
  );
}
