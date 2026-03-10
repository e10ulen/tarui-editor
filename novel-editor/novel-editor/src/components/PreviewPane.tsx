// lodash.debounce 導入（npm install lodash）
import debounce from 'lodash/debounce';

const debouncedUpdatePreview = debounce(async (value: string) => {
  if (!value || !projectDir) return;
  try {
    const html = await invoke('render_markdown', { content: value, projectDir });
    setPreviewHtml(html);
  } catch (e) {}
}, 800);  // 800ms に変更

const handleEditorChange = (value: string | undefined) => {
  if (value !== undefined) {
    setContent(value);
    debouncedUpdatePreview(value);
  }
};