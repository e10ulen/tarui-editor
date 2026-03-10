// src/App.tsx
import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { invoke } from '@tauri-apps/api/core'
import debounce from 'lodash/debounce'
import SplitPane from 'react-split-pane'  // 正しいインポート
import './index.css'  // Tailwindが入っているファイル

// Monaco を lazy loading（重さ対策）
const MonacoEditor = lazy(() => import('@monaco-editor/react'))

interface FileNode {
  name: string
  path: string
  is_dir: boolean
  children: FileNode[]
}

function App() {
  const [projectDir, setProjectDir] = useState<string | null>(null)
  const [fileTree, setFileTree] = useState<FileNode[]>([])
  const [currentFile, setCurrentFile] = useState<string | null>(null)
  const [content, setContent] = useState<string>('')
  const [previewHtml, setPreviewHtml] = useState<string>('')

  const openProject = async () => {
    try {
      const dir: string = await invoke('open_project')
      setProjectDir(dir)

      const tree: FileNode[] = await invoke('get_project_files', { projectDir: dir })
      setFileTree(tree)
    } catch (err) {
      console.error(err)
      alert('プロジェクトを開けませんでした')
    }
  }

  const openFile = async (path: string) => {
    if (!path.endsWith('.md')) return

    try {
      const text: string = await invoke('read_file', { path })
      setCurrentFile(path)
      setContent(text)

      const html: string = await invoke('render_markdown', { content: text, projectDir })
      setPreviewHtml(html)
    } catch (err) {
      console.error(err)
    }
  }

  // debounce を useMemo で安定化
  const debouncedUpdatePreview = useMemo(
    () =>
      debounce(async (val: string) => {
        if (!val || !projectDir) return
        try {
          const html = await invoke('render_markdown', { content: val, projectDir })
          setPreviewHtml(html)
        } catch {}
      }, 800),
    [projectDir]
  )

  const handleEditorChange = (value: string | undefined) => {
    if (value !== undefined) {
      setContent(value)
      debouncedUpdatePreview(value)
    }
  }

  // debounce のクリーンアップ
  useEffect(() => {
    return () => {
      debouncedUpdatePreview.cancel()
    }
  }, [debouncedUpdatePreview])

  const renderTree = (nodes: FileNode[]) => (
    <ul className="pl-4">
      {nodes.map((node) => (
        <li key={node.path}>
          {node.is_dir ? (
            <details>
              <summary className="cursor-pointer font-medium">{node.name}</summary>
              {node.children.length > 0 && renderTree(node.children)}
            </details>
          ) : (
            <div
              className="cursor-pointer hover:bg-gray-100 px-2 py-1"
              onClick={() => openFile(node.path)}
            >
              {node.name}
            </div>
          )}
        </li>
      ))}
    </ul>
  )

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-gray-800 text-white p-3 flex justify-between">
        <h1 className="text-lg font-bold">Novel Editor</h1>
        <button
          onClick={openProject}
          className="bg-blue-600 hover:bg-blue-700 px-4 py-1 rounded"
        >
          プロジェクトを開く
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-64 bg-gray-100 border-r overflow-auto p-2">
          {projectDir ? (
            <>
              <p className="text-sm text-gray-600 mb-2">現在のプロジェクト: {projectDir}</p>
              {fileTree.length > 0 ? renderTree(fileTree) : <p>ファイルがありません</p>}
            </>
          ) : (
            <p className="text-gray-500">プロジェクトを選択してください</p>
          )}
        </aside>

        {currentFile ? (
          <SplitPane split="vertical" minSize={300} defaultSize="50%">
            <div className="h-full">
              <Suspense fallback={<div className="h-full flex items-center justify-center text-gray-500">エディタ読み込み中...</div>}>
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

            <div
              className="h-full p-8 overflow-auto prose max-w-none"
              style={{
                writingMode: 'vertical-rl',
                textOrientation: 'mixed',
                direction: 'rtl',
                background: '#fdfaf0',
                color: '#2d2d2d',
                fontFamily: "Yu Gothic, Meiryo, 'Noto Serif JP', serif",
                fontSize: '18px',
                lineHeight: 1.8,
                letterSpacing: '0.05em',
              }}
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </SplitPane>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Markdownファイルを選択してください
          </div>
        )}
      </div>
    </div>
  )
}

export default App