import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Play,
  Plug,
  Radio,
  Terminal,
  X,
} from 'lucide-react';
import { fetchMcpInfo, invokeMcpRpc } from '../utils/aiClient';

export interface McpEventEntry {
  id: string;
  tool: string;
  summary: string;
  timestamp: string;
}

interface McpServerModalProps {
  isOpen: boolean;
  onClose: () => void;
  sseConnected: boolean;
  recentEvents: McpEventEntry[];
  onNotify: (msg: string) => void;
}

type ClientTab = 'claude-code' | 'chatgpt' | 'gemini' | 'antigravity';

export const McpServerModal: React.FC<McpServerModalProps> = ({
  isOpen,
  onClose,
  sseConnected,
  recentEvents,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<ClientTab>('claude-code');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [endpoint, setEndpoint] = useState<string>('');
  const [tools, setTools] = useState<{ name: string; description: string }[]>([]);
  const [testTool, setTestTool] = useState<string>('jarvis_create_design');
  const [testPrompt, setTestPrompt] = useState<string>('Modern fintech analytics screen with clean KPI cards');
  const [testing, setTesting] = useState(false);
  const [rpcOutput, setRpcOutput] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    const fallbackEndpoint = `${window.location.origin}/api/mcp`;
    setEndpoint(fallbackEndpoint);
    fetchMcpInfo()
      .then((info) => {
        if (info?.endpoint) setEndpoint(info.endpoint);
        if (Array.isArray(info?.tools)) setTools(info.tools);
      })
      .catch(() => {
        // fallback already set
      });
  }, [isOpen]);

  if (!isOpen) return null;

  const mcpUrl = endpoint || `${window.location.origin}/api/mcp`;

  const configSnippets: Record<ClientTab, { title: string; subtitle: string; code: string }> = {
    'claude-code': {
      title: 'Claude Code CLI',
      subtitle: 'Run this command in your terminal to connect Claude Code directly to Jarvis Code Studio:',
      code: `claude mcp add --transport http jarvis-code-studio ${mcpUrl}`,
    },
    chatgpt: {
      title: 'ChatGPT MCP Connector',
      subtitle: 'In ChatGPT Settings -> Connectors -> Developer Mode -> New MCP Server, paste this HTTP endpoint:',
      code: JSON.stringify(
        {
          name: 'Jarvis Code Studio',
          transport: 'streamable-http',
          url: mcpUrl,
          authentication: 'none',
        },
        null,
        2
      ),
    },
    gemini: {
      title: 'Gemini CLI (~/.gemini/settings.json)',
      subtitle: 'Add Jarvis Code Studio to your Gemini CLI mcpServers configuration:',
      code: JSON.stringify(
        {
          mcpServers: {
            'jarvis-code-studio': {
              httpUrl: mcpUrl,
            },
          },
        },
        null,
        2
      ),
    },
    antigravity: {
      title: 'Antigravity IDE (mcp_config.json)',
      subtitle: 'Add this server entry to Antigravity MCP Servers so agents can design & edit your canvas live:',
      code: JSON.stringify(
        {
          mcpServers: {
            'jarvis-code-studio': {
              serverUrl: mcpUrl,
              transport: 'http',
            },
          },
        },
        null,
        2
      ),
    },
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleRunLiveRpc = async () => {
    setTesting(true);
    setRpcOutput('');
    try {
      const args: Record<string, unknown> =
        testTool === 'jarvis_create_design'
          ? { prompt: testPrompt.trim() || 'Clean SaaS hero layout' }
          : testTool === 'jarvis_reverse_engineer_url'
            ? { url: testPrompt.trim() || 'https://linear.app' }
            : testTool === 'jarvis_redesign_template'
              ? { stylePrompt: testPrompt.trim() || 'Minimalist dark bento template', mode: 'redesign' }
              : testTool === 'jarvis_update_selected_element'
                ? { instruction: testPrompt.trim() || 'Make this component glowing cyan pill' }
                : testTool === 'jarvis_add_component'
                  ? { elementType: 'button', label: testPrompt.trim() || 'Launch Now' }
                  : { textMatch: testPrompt.trim() || 'Login', fontSizeDelta: -2, scope: 'project' };

      const res = await invokeMcpRpc('tools/call', { name: testTool, arguments: args });
      setRpcOutput(JSON.stringify(res, null, 2));
      onNotify(`MCP tool "${testTool}" dispatched live to canvas`);
    } catch (err) {
      setRpcOutput(err instanceof Error ? err.message : 'MCP RPC test failed');
    } finally {
      setTesting(false);
    }
  };

  const currentSnippet = configSnippets[activeTab];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[88vh] rounded-2xl bg-[#0B1020] border border-[#233058] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#0F162D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-violet-600 flex items-center justify-center shadow-lg shrink-0">
              <Plug className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white truncate">
                  Jarvis Code Studio · Live MCP Server
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    sseConnected
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                  }`}
                >
                  <Radio className="w-2.5 h-2.5" />
                  {sseConnected ? 'Canvas Bridge Live' : 'Connecting...'}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Connect Claude Code, ChatGPT, Gemini CLI &amp; Antigravity directly to edit this canvas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Endpoint Copy Box */}
          <div className="p-3.5 rounded-xl bg-[#070B16] border border-[#1E2A4D] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                MCP JSON-RPC 2.0 Endpoint (Streamable HTTP)
              </span>
              <button
                type="button"
                onClick={() => copyText('endpoint', mcpUrl)}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-slate-200 flex items-center gap-1.5"
              >
                {copiedKey === 'endpoint' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy URL</span>
                  </>
                )}
              </button>
            </div>
            <div className="font-mono text-xs text-cyan-200 break-all select-all">{mcpUrl}</div>
          </div>

          {/* Client Setup Tabs */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  ['claude-code', 'Claude Code'],
                  ['chatgpt', 'ChatGPT'],
                  ['gemini', 'Gemini CLI'],
                  ['antigravity', 'Antigravity'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                    activeTab === id
                      ? 'bg-violet-600/25 border-violet-400/60 text-white shadow-[0_0_18px_rgba(124,58,237,0.3)]'
                      : 'bg-[#111830] border-[#1E294D] text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-[#10172C] border border-[#22305A] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-white">{currentSnippet.title}</div>
                  <div className="text-[11px] text-slate-400">{currentSnippet.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(activeTab, currentSnippet.code)}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-xs font-semibold text-cyan-200 flex items-center gap-1.5 shrink-0"
                >
                  {copiedKey === activeTab ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Config</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-[#060912] border border-white/10 text-[11px] font-mono text-cyan-100 overflow-x-auto leading-relaxed">
                {currentSnippet.code}
              </pre>
            </div>
          </div>

          {/* Exposed MCP Tools */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-violet-400" />
              <span>Exposed Jarvis MCP Tools ({tools.length || 6})</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {tools.map((t) => (
                <div
                  key={t.name}
                  className="p-2.5 rounded-xl bg-[#0F162A] border border-[#1E2849] space-y-0.5"
                >
                  <div className="text-[11px] font-mono font-bold text-cyan-300">{t.name}</div>
                  <div className="text-[11px] text-slate-400 leading-snug">{t.description}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Built-in Live MCP Tester */}
          <div className="p-4 rounded-xl bg-[#0F162C] border border-cyan-500/30 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Terminal className="w-3.5 h-3.5 text-cyan-300" />
              <span>Live MCP Tool Tester (Executes on Your Active Canvas)</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={testTool}
                onChange={(e) => setTestTool(e.target.value)}
                className="px-2.5 py-2 rounded-lg bg-[#070B16] border border-[#23315C] text-xs font-mono text-cyan-200 outline-none"
              >
                <option value="jarvis_create_design">jarvis_create_design</option>
                <option value="jarvis_reverse_engineer_url">jarvis_reverse_engineer_url</option>
                <option value="jarvis_redesign_template">jarvis_redesign_template</option>
                <option value="jarvis_update_selected_element">jarvis_update_selected_element</option>
                <option value="jarvis_bulk_update_elements">jarvis_bulk_update_elements</option>
                <option value="jarvis_add_component">jarvis_add_component</option>
              </select>
              <input
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                placeholder="Prompt or matching text..."
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#070B16] border border-[#23315C] text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                disabled={testing}
                onClick={handleRunLiveRpc}
                className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{testing ? 'Sending...' : 'Test MCP'}</span>
              </button>
            </div>
            {rpcOutput && (
              <pre className="p-2.5 rounded-lg bg-[#050811] border border-white/10 text-[10px] font-mono text-emerald-300 max-h-32 overflow-auto">
                {rpcOutput}
              </pre>
            )}
          </div>

          {/* Live Incoming Events Log */}
          {recentEvents.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Recent Live MCP Events
              </div>
              <div className="space-y-1 max-h-28 overflow-y-auto">
                {recentEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="px-3 py-1.5 rounded-lg bg-[#080C18] border border-white/8 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="font-mono text-cyan-300 truncate">{ev.tool}</span>
                    <span className="text-slate-300 truncate flex-1">{ev.summary}</span>
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">{ev.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
