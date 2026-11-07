"use client";

import { useEffect, useRef } from "react";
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

const KELAS_KONTEN_EDITOR = cn(
  "min-h-24 px-3 py-2 text-sm focus:outline-none",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_p]:mb-2 last:[&_p]:mb-0",
);

/** Kerangka statis (dipakai saat read-only/terkunci maupun sebagai kerangka awal sebelum Tiptap selesai mount agar CLS = 0). */
function KerangkaEditorStatis({
  value,
  disabled,
  placeholder,
}: {
  value: string;
  disabled?: boolean;
  placeholder?: string;
}) {
  const kosong = !value || value === "<p></p>";
  return (
    <div className={cn("rounded-md border", disabled && "opacity-60")}>
      <div className="flex items-center gap-1 border-b p-1">
        <Button type="button" variant="ghost" size="icon" className="size-7" disabled>
          <Bold className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-7" disabled>
          <Italic className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-7" disabled>
          <List className="size-4" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="size-7" disabled>
          <ListOrdered className="size-4" />
        </Button>
      </div>
      {kosong ? (
        <div className={ cn(KELAS_KONTEN_EDITOR, "text-muted-foreground/60") }>
          {placeholder ?? ""}
        </div>
      ) : (
        <div
          className={KELAS_KONTEN_EDITOR}
          dangerouslySetInnerHTML={{ __html: value }}
        />
      )}
    </div>
  );
}

/** Editor teks kaya generik (Tiptap) — hanya menginisialisasi instance ProseMirror saat mode aktif (!disabled). */
export function EditorWysiwyg({ value, onChange, disabled, placeholder }: Props) {
  if (disabled) {
    return <KerangkaEditorStatis value={value} disabled placeholder={placeholder} />;
  }
  return <EditorWysiwygAktif value={value} onChange={onChange} placeholder={placeholder} />;
}

function EditorWysiwygAktif({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const lastHtmlRef = useRef<string>(value);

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
    editable: true,
    immediatelyRender: false, // wajib utk Next.js (hindari mismatch SSR)
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      lastHtmlRef.current = html;
      onChange(html);
    },
    editorProps: {
      attributes: {
        class: KELAS_KONTEN_EDITOR,
        ...(placeholder ? { "data-placeholder": placeholder } : {}),
      },
    },
  });

  // Sinkronkan bila `value` berubah dari luar (mis. form direset) tanpa memicu serialisasi ulang pada tiap ketikan.
  useEffect(() => {
    if (editor && value !== lastHtmlRef.current) {
      lastHtmlRef.current = value;
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) {
    return <KerangkaEditorStatis value={value} placeholder={placeholder} />;
  }

  return (
    <div className="rounded-md border">
      <div className="flex items-center gap-1 border-b p-1">
        <TombolFormat editor={editor} nama="bold" aksi={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="size-4" />
        </TombolFormat>
        <TombolFormat editor={editor} nama="italic" aksi={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="size-4" />
        </TombolFormat>
        <TombolFormat editor={editor} nama="bulletList" aksi={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="size-4" />
        </TombolFormat>
        <TombolFormat editor={editor} nama="orderedList" aksi={() => editor.chain().focus().toggleOrderedList().run()}>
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
