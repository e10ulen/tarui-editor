// src/components/EditorPane.tsx
import { lazy, Suspense } from 'react'

const MonacoEditor = lazy(() => import('@monaco-editor/react'))

interface EditorPaneProps {
  content: string
  handleEditorChange: (value: string | undefined) => void
}

export default function EditorPane({ content, handleEditorChange }: EditorPaneProps) {
  return (
    <div className="h-full">
      <Suspense fallback={<div className="h-full flex items-center justify-center text-gray-500">読み込み中...</div>}>
        <MonacoEditor
          height="100%"
          defaultLanguage="markdown"
          value={content}
          onChange={handleEditorChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 16,
            lineNumbers: 'on',
          }}
        />
      </Suspense>
    </div>
  )
}