import React from 'react';

const KEYWORDS = new Set([
  'include', 'define', 'int', 'void', 'char', 'float', 'double', 'long', 'short',
  'const', 'return', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break',
  'continue', 'struct', 'typedef', 'sizeof', 'NULL', 'true', 'false',
  'def', 'class', 'from', 'import', 'as', 'in', 'not', 'and', 'or', 'None',
  'True', 'False', 'elif', 'raise', 'try', 'except', 'with', 'pass', 'lambda',
  'public', 'private', 'protected', 'static', 'new', 'this', 'extends', 'implements',
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'CREATE', 'TABLE', 'JOIN',
  'GROUP', 'BY', 'ORDER', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'function', 'let', 'var', 'async', 'await', 'export', 'default',
]);

const BUILTINS = new Set([
  'printf', 'scanf', 'malloc', 'free', 'strlen', 'strcpy', 'print', 'len', 'range',
  'deque', 'enumerate', 'append', 'pop', 'popleft', 'int', 'str', 'list', 'dict',
  'set', 'System', 'out', 'println', 'Math', 'OverflowError',
]);

const TOKEN_REGEX =
  /(\/\/.*$|#include\b|#define\b|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b)/gm;

/**
 * Pure React JSX syntax highlighter (no raw HTML injection).
 */
export function renderHighlightedLine(line: string, language: string): React.ReactNode {
  if (!line) return '\u00A0';

  const isPython = language.toLowerCase().includes('python');
  const trimmed = line.trimStart();

  // Whole-line comment check
  if ((isPython && trimmed.startsWith('#')) || (!isPython && trimmed.startsWith('//'))) {
    return <span className="text-slate-400 italic">{line}</span>;
  }

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    const start = match.index;
    const token = match[0];

    if (start > lastIndex) {
      nodes.push(line.slice(lastIndex, start));
    }

    let className = 'text-slate-100';
    if (token.startsWith('#include') || token.startsWith('#define')) {
      className = 'text-sky-300 font-medium';
    } else if (token.startsWith('//') || (isPython && token.startsWith('#'))) {
      className = 'text-slate-400 italic';
    } else if (token.startsWith('"') || token.startsWith("'")) {
      className = 'text-emerald-300';
    } else if (/^\d/.test(token)) {
      className = 'text-amber-300';
    } else if (KEYWORDS.has(token)) {
      className = 'text-indigo-300 font-medium';
    } else if (BUILTINS.has(token)) {
      className = 'text-cyan-300';
    }

    nodes.push(
      <span key={`${start}-${token}`} className={className}>
        {token}
      </span>
    );
    lastIndex = start + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

export function getFileExtension(language: string): string {
  const map: Record<string, string> = {
    c: 'c',
    'c++': 'cpp',
    cpp: 'cpp',
    python: 'py',
    java: 'java',
    javascript: 'js',
    typescript: 'ts',
    sql: 'sql',
    html: 'html',
    css: 'css',
    bash: 'sh',
  };
  return map[language.trim().toLowerCase()] || 'txt';
}
