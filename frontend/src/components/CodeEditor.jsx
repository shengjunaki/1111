import React from 'react';
import Editor from '@monaco-editor/react';

/**
 * 代码编辑器组件
 * 使用 Monaco Editor 提供 Python 语法高亮
 */
function CodeEditor({ value, onChange }) {
    const handleEditorChange = (newValue) => {
        onChange(newValue);
    };

    // Monaco Editor 配置
    const editorOptions = {
        minimap: { enabled: false },
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        lineNumbers: 'on',
        roundedSelection: true,
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 4,
        wordWrap: 'on',
        renderLineHighlight: 'all',
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        smoothScrolling: true,
        padding: { top: 16, bottom: 16 },
        folding: true,
        foldingHighlight: true,
        showFoldingControls: 'mouseover',
        bracketPairColorization: { enabled: true },
        guides: {
            bracketPairs: true,
            indentation: true,
        },
    };

    // 自定义深色主题
    const handleEditorMount = (editor, monaco) => {
        // 定义自定义主题
        monaco.editor.defineTheme('dlVisualizer', {
            base: 'vs-dark',
            inherit: true,
            rules: [
                { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
                { token: 'keyword', foreground: 'c084fc' },
                { token: 'string', foreground: '34d399' },
                { token: 'number', foreground: 'fbbf24' },
                { token: 'type', foreground: '60a5fa' },
                { token: 'function', foreground: '818cf8' },
                { token: 'variable', foreground: 'f0f0f5' },
                { token: 'operator', foreground: 'f472b6' },
                { token: 'decorator', foreground: 'f59e0b' },
            ],
            colors: {
                'editor.background': '#1a1a2e',
                'editor.foreground': '#f0f0f5',
                'editorLineNumber.foreground': '#6b7280',
                'editorLineNumber.activeForeground': '#818cf8',
                'editor.selectionBackground': '#6366f140',
                'editor.lineHighlightBackground': '#252540',
                'editorCursor.foreground': '#818cf8',
                'editorWhitespace.foreground': '#3b3b5a',
                'editorIndentGuide.background': '#3b3b5a',
                'editorIndentGuide.activeBackground': '#6366f1',
                'editor.selectionHighlightBackground': '#6366f120',
                'editorBracketMatch.background': '#6366f140',
                'editorBracketMatch.border': '#6366f1',
                'scrollbarSlider.background': '#25254080',
                'scrollbarSlider.hoverBackground': '#6366f180',
                'scrollbarSlider.activeBackground': '#6366f1',
            },
        });

        // 应用主题
        monaco.editor.setTheme('dlVisualizer');
    };

    return (
        <Editor
            height="100%"
            defaultLanguage="python"
            value={value}
            onChange={handleEditorChange}
            onMount={handleEditorMount}
            options={editorOptions}
            loading={
                <div className="loading">
                    <span className="loading-spinner" />
                    加载编辑器...
                </div>
            }
        />
    );
}

export default CodeEditor;
