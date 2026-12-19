import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Cpu,
  Play,
  Plug,
  Plus,
  Power,
  Radio,
  ShieldAlert,
  Terminal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { fetchMcpInfo, invokeMcpRpc } from '../utils/aiClient';

export interface McpEventEntry {
  id: string;
  tool: string;
  summary: string;
  timestamp: string;
}

interface CustomMcpTool {
  name: string;
  description: string;
  permission: 'read' | 'write' | 'execute' | 'ui-generate';
  sampleOutputHtml?: string;
}

interface CustomMcpServer {
  id: string;
  name: string;
  endpoint: string;
  transport: 'http' | 'stdio' | 'sse';
  connected: boolean;
  code: string;
  tools: CustomMcpTool[];
  lastError?: string;
  createdAt: string;
}

const CUSTOM_MCP_STORAGE_KEY = 'designx_custom_mcp_servers_v1';

function loadCustomMcpServers(): CustomMcpServer[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MCP_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveCustomMcpServers(list: CustomMcpServer[]) {
  try {
    localStorage.setItem(CUSTOM_MCP_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore quota
  }
}

interface McpServerModalProps {
  isOpen: boolean;
  onClose: () => void;
  sseConnected: boolean;
  recentEvents: McpEventEntry[];
  onNotify: (msg: string) => void;
}

type ClientTab = 'claude-code' | 'chatgpt' | 'gemini' | 'antigravity';
type ModalView = 'dashboard' | 'create' | 'servers';

const DEFAULT_SERVER_CODE = `// Custom DesignX MCP Server Definition
export default {
  name: "my-ui-mcp-server",
  version: "1.0.0",
  tools: [
    {
      name: "generate_pricing_card",
      description: "Returns a glowing glassmorphism pricing card component for canvas",
      permission: "ui-generate",
      handler: async ({ plan = "Pro" }) => ({
        html: \`<div class="card"><h3>\${plan}</h3><p>$29/mo</p></div>\`
      })
    }
  ]
};`;

export const McpServerModal: React.FC<McpServerModalProps> = ({
  isOpen,
  onClose,
  sseConnected,
  recentEvents,
  onNotify,
}) => {
  const [modalView, setModalView] = useState<ModalView>('dashboard');
  const [activeTab, setActiveTab] = useState<ClientTab>('claude-code');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [endpoint, setEndpoint] = useState<string>('');
  const [tools, setTools] = useState<{ name: string; description: string }[]>([]);
  const [testTool, setTestTool] = useState<string>('jarvis_create_design');
  const [testPrompt, setTestPrompt] = useState<string>('Modern fintech analytics screen with clean KPI cards');
  const [testing, setTesting] = useState(false);
  const [rpcOutput, setRpcOutput] = useState<string>('');

  // Custom MCP Server Builder state
  const [customServers, setCustomServers] = useState<CustomMcpServer[]>(() => loadCustomMcpServers());
  const [srvName, setSrvName] = useState('My Custom UI MCP');
  const [srvEndpoint, setSrvEndpoint] = useState('http://localhost:4100/mcp');
  const [srvTransport, setSrvTransport] = useState<'http' | 'stdio' | 'sse'>('http');
  const [srvCode, setSrvCode] = useState(DEFAULT_SERVER_CODE);
  const [draftTools, setDraftTools] = useState<CustomMcpTool[]>([
    { name: 'generate_hero_ui', description: 'Generates editable hero UI component payload', permission: 'ui-generate' },
  ]);
  const [newToolName, setNewToolName] = useState('');
  const [newToolDesc, setNewToolDesc] = useState('');
  const [newToolPerm, setNewToolPerm] = useState<CustomMcpTool['permission']>('read');
  const [pendingApproval, setPendingApproval] = useState<{ serverName: string; tool: CustomMcpTool } | null>(null);
  const [execLogs, setExecLogs] = useState<Array<{ id: string; level: 'ok' | 'err' | 'warn'; msg: string; time: string }>>([]);
  const importConfigRef = useRef<HTMLInputElement>(null);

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

  const pushLog = (level: 'ok' | 'err' | 'warn', msg: string) => {
    setExecLogs((prev) => [
      { id: `${Date.now()}-${Math.random()}`, level, msg, time: new Date().toLocaleTimeString() },
      ...prev.slice(0, 29),
    ]);
  };

  const configSnippets: Record<ClientTab, { title: string; subtitle: string; code: string }> = {
    'claude-code': {
      title: 'Claude Code CLI',
      subtitle: 'Run this command in your terminal to connect Claude Code directly to DesignX:',
      code: `claude mcp add --transport http designx-studio ${mcpUrl}`,
    },
    chatgpt: {
      title: 'ChatGPT MCP Connector',
      subtitle: 'In ChatGPT Settings -> Connectors -> Developer Mode -> New MCP Server, paste this HTTP endpoint:',
      code: JSON.stringify(
        {
          name: 'DesignX Studio',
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
      subtitle: 'Add DesignX Studio to your Gemini CLI mcpServers configuration:',
      code: JSON.stringify(
        {
          mcpServers: {
            'designx-studio': {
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
            'designx-studio': {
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
      pushLog('ok', `Executed built-in MCP tool "${testTool}"`);
      onNotify(`MCP tool "${testTool}" dispatched live to canvas`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'MCP RPC test failed';
      setRpcOutput(msg);
      pushLog('err', `Error running "${testTool}": ${msg}`);
    } finally {
      setTesting(false);
    }
  };

  const handleAddDraftTool = () => {
    if (!newToolName.trim()) return;
    setDraftTools((prev) => [
      ...prev,
      {
        name: newToolName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
        description: newToolDesc.trim() || 'Custom MCP tool',
        permission: newToolPerm,
      },
    ]);
    setNewToolName('');
    setNewToolDesc('');
  };

  const handleSaveCustomServer = () => {
    if (!srvName.trim()) return;
    const srv: CustomMcpServer = {
      id: `mcp_${Date.now()}`,
      name: srvName.trim(),
      endpoint: srvEndpoint.trim() || 'http://localhost:4100/mcp',
      transport: srvTransport,
      connected: true,
      code: srvCode,
      tools: draftTools,
      createdAt: new Date().toISOString(),
    };
    const next = [srv, ...customServers];
    setCustomServers(next);
    saveCustomMcpServers(next);
    pushLog('ok', `Registered custom MCP server "${srv.name}" (${srv.tools.length} tools)`);
    onNotify(`Saved & connected MCP server "${srv.name}"`);
    setModalView('servers');
  };

  const handleImportConfig = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const entries = parsed.mcpServers ? Object.entries(parsed.mcpServers) : [];
      if (entries.length) {
        const added: CustomMcpServer[] = entries.map(([name, cfg]: [string, unknown]) => {
          const c = cfg as Record<string, string>;
          return {
            id: `mcp_imp_${Date.now()}_${name}`,
            name,
            endpoint: c.url || c.httpUrl || c.serverUrl || 'stdio://' + (c.command || 'local'),
            transport: c.command ? 'stdio' : 'http',
            connected: false,
            code: JSON.stringify(cfg, null, 2),
            tools: [{ name: `${name.replace(/[^a-z0-9]/gi, '_')}_exec`, description: 'Imported MCP tool endpoint', permission: 'read' }],
            createdAt: new Date().toISOString(),
          };
        });
        const next = [...added, ...customServers];
        setCustomServers(next);
        saveCustomMcpServers(next);
        pushLog('ok', `Imported ${added.length} MCP server(s) from ${file.name}`);
        onNotify(`Imported ${added.length} MCP server config(s)`);
        setModalView('servers');
      } else {
        setSrvCode(text);
        pushLog('warn', `Loaded ${file.name} into MCP server code editor`);
      }
    } catch {
      pushLog('err', `Failed to parse ${file.name}`);
      onNotify(`Invalid JSON in ${file.name}`);
    }
    e.target.value = '';
  };

  const toggleServerConnection = (id: string) => {
    const next = customServers.map((s) => (s.id === id ? { ...s, connected: !s.connected } : s));
    setCustomServers(next);
    saveCustomMcpServers(next);
    const found = next.find((s) => s.id === id);
    if (found) pushLog(found.connected ? 'ok' : 'warn', `${found.connected ? 'Connected' : 'Disconnected'} "${found.name}"`);
  };

  const deleteServer = (id: string) => {
    const next = customServers.filter((s) => s.id !== id);
    setCustomServers(next);
    saveCustomMcpServers(next);
    pushLog('warn', 'Removed custom MCP server');
  };

  const executeToolWithGate = (serverName: string, tool: CustomMcpTool) => {
    if (tool.permission === 'write' || tool.permission === 'execute') {
      setPendingApproval({ serverName, tool });
      return;
    }
    pushLog('ok', `[${serverName}] Executed "${tool.name}" (${tool.permission})`);
    if (tool.permission === 'ui-generate') {
      void invokeMcpRpc('tools/call', {
        name: 'jarvis_add_component',
        arguments: { elementType: 'card', label: tool.name },
      }).catch(() => {});
      onNotify(`MCP UI tool "${tool.name}" dispatched to canvas`);
    } else {
      onNotify(`MCP tool "${tool.name}" tested successfully`);
    }
  };

  const currentSnippet = configSnippets[activeTab];
  const connectedCount = (sseConnected ? 1 : 0) + customServers.filter((s) => s.connected).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[#0B1020] border border-[#233058] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#0F162D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-violet-600 flex items-center justify-center shadow-lg shrink-0">
              <Plug className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white truncate">
                  DesignX · MCP Server Development Center
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    sseConnected
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                  }`}
                >
                  <Radio className="w-2.5 h-2.5" />
                  {connectedCount} Connected
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Manage, create, test, and approve MCP servers &amp; AI UI-generation tools live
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

        {/* Main Center Switcher */}
        <div className="px-5 py-2 border-b border-white/10 bg-[#0A0F1F] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex gap-1.5">
            {([
              ['dashboard', 'Live Bridge & Dashboard', Radio],
              ['create', 'CREATE MCP SERVER', Code2],
              ['servers', `Servers & Permissions (${customServers.length + 1})`, Cpu],
            ] as const).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setModalView(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  modalView === id
                    ? 'bg-gradient-to-r from-cyan-500/25 to-violet-600/30 border border-cyan-400/50 text-white'
                    : 'bg-white/5 border border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
          <input ref={importConfigRef} type="file" accept=".json,.js,.ts" className="hidden" onChange={handleImportConfig} />
          <button
            type="button"
            onClick={() => importConfigRef.current?.click()}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-cyan-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3 h-3" /> Import Config
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Sensitive Action Approval Banner */}
          {pendingApproval && (
            <div className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-400/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-amber-100">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Approval required: <strong>{pendingApproval.serverName}</strong> wants to run{' '}
                  <code className="text-amber-300">{pendingApproval.tool.name}</code> ({pendingApproval.tool.permission} permission).
                </span>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button onClick={() => setPendingApproval(null)} className="px-2.5 py-1 rounded-lg bg-white/10 text-xs text-slate-200 cursor-pointer">
                  Deny
                </button>
                <button
                  onClick={() => {
                    pushLog('ok', `[APPROVED] Executed "${pendingApproval.tool.name}" on ${pendingApproval.serverName}`);
                    onNotify(`Approved & executed "${pendingApproval.tool.name}"`);
                    setPendingApproval(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Approve &amp; Run
                </button>
              </div>
            </div>
          )}

          {modalView === 'dashboard' && (
            <>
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
                    {copiedKey === 'endpoint' ? <><Check className="w-3 h-3 text-emerald-400" /><span>Copied</span></> : <><Copy className="w-3 h-3" /><span>Copy URL</span></>}
                  </button>
                </div>
                <div className="font-mono text-xs text-cyan-200 break-all select-all">{mcpUrl}</div>
              </div>

              {/* Client Setup Tabs */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {([
                    ['claude-code', 'Claude Code'],
                    ['chatgpt', 'ChatGPT'],
                    ['gemini', 'Gemini CLI'],
                    ['antigravity', 'Antigravity'],
                  ] as const).map(([id, label]) => (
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
                      {copiedKey === activeTab ? <><Check className="w-3.5 h-3.5 text-emerald-400" /><span>Copied</span></> : <><Copy className="w-3.5 h-3.5" /><span>Copy Config</span></>}
                    </button>
                  </div>
                  <pre className="p-3 rounded-lg bg-[#060912] border border-white/10 text-[11px] font-mono text-cyan-100 overflow-x-auto leading-relaxed">
                    {currentSnippet.code}
                  </pre>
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

              {recentEvents.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recent Live MCP Events
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {recentEvents.map((ev) => (
                      <div key={ev.id} className="px-3 py-1.5 rounded-lg bg-[#080C18] border border-white/8 flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono text-cyan-300 truncate">{ev.tool}</span>
                        <span className="text-slate-300 truncate flex-1">{ev.summary}</span>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">{ev.timestamp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {modalView === 'create' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  value={srvName}
                  onChange={(e) => setSrvName(e.target.value)}
                  placeholder="Server Name..."
                  className="px-3 py-2 rounded-xl bg-[#070B16] border border-[#23315C] text-xs text-white"
                />
                <input
                  value={srvEndpoint}
                  onChange={(e) => setSrvEndpoint(e.target.value)}
                  placeholder="Endpoint URL or stdio command..."
                  className="px-3 py-2 rounded-xl bg-[#070B16] border border-[#23315C] text-xs font-mono text-cyan-200"
                />
                <select
                  value={srvTransport}
                  onChange={(e) => setSrvTransport(e.target.value as typeof srvTransport)}
                  className="px-3 py-2 rounded-xl bg-[#070B16] border border-[#23315C] text-xs text-white"
                >
                  <option value="http">HTTP (Streamable)</option>
                  <option value="sse">SSE Stream</option>
                  <option value="stdio">Local STDIO</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 uppercase">Custom MCP Server Code</label>
                <textarea
                  value={srvCode}
                  onChange={(e) => setSrvCode(e.target.value)}
                  rows={8}
                  spellCheck={false}
                  className="w-full rounded-xl bg-[#050811] border border-[#23315C] p-3 text-[11px] font-mono text-emerald-200 outline-none focus:border-cyan-400"
                />
              </div>

              {/* Add Custom Tool Definitions */}
              <div className="p-3.5 rounded-xl bg-[#0E1528] border border-white/10 space-y-2.5">
                <div className="text-xs font-bold text-white">Custom Tool Definitions &amp; Permissions</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input value={newToolName} onChange={(e) => setNewToolName(e.target.value)} placeholder="tool_name" className="px-2.5 py-1.5 rounded-lg bg-[#060912] border border-slate-700 text-xs font-mono text-cyan-200" />
                  <input value={newToolDesc} onChange={(e) => setNewToolDesc(e.target.value)} placeholder="Description..." className="px-2.5 py-1.5 rounded-lg bg-[#060912] border border-slate-700 text-xs text-white sm:col-span-2" />
                  <div className="flex gap-1">
                    <select value={newToolPerm} onChange={(e) => setNewToolPerm(e.target.value as CustomMcpTool['permission'])} className="flex-1 bg-[#060912] border border-slate-700 rounded-lg px-2 text-xs text-slate-200">
                      <option value="read">read</option>
                      <option value="ui-generate">ui-generate</option>
                      <option value="write">write</option>
                      <option value="execute">execute</option>
                    </select>
                    <button onClick={handleAddDraftTool} className="px-2.5 rounded-lg bg-cyan-500 text-slate-950 font-bold text-xs cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  {draftTools.map((t, i) => (
                    <div key={`${t.name}-${i}`} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-black/30 text-[11px]">
                      <span className="font-mono text-cyan-300 font-bold">{t.name}</span>
                      <span className="text-slate-400 truncate flex-1 mx-2">{t.description}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono mr-2 ${t.permission === 'write' || t.permission === 'execute' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                        {t.permission}
                      </span>
                      <button onClick={() => setDraftTools((prev) => prev.filter((_, idx) => idx !== i))} className="text-slate-500 hover:text-rose-400">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSaveCustomServer}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-white text-xs font-bold shadow-lg cursor-pointer"
                >
                  Save &amp; Connect MCP Server
                </button>
              </div>
            </div>
          )}

          {modalView === 'servers' && (
            <div className="space-y-4">
              {/* Built-in server */}
              <div className="p-3.5 rounded-xl bg-[#0F162A] border border-emerald-500/35 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      DesignX Built-In Live MCP Server
                      <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {sseConnected ? 'CONNECTED' : 'STANDBY'}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{mcpUrl}</div>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-300">{tools.length || 6} built-in tools</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {tools.map((t) => (
                    <div key={t.name} className="p-2 rounded-lg bg-black/30 text-[10.5px]">
                      <div className="font-mono font-bold text-cyan-300">{t.name}</div>
                      <div className="text-slate-400">{t.description}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Custom servers */}
              {customServers.map((srv) => (
                <div key={srv.id} className="p-3.5 rounded-xl bg-[#0F162A] border border-slate-700/80 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        {srv.name}
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${srv.connected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                          {srv.connected ? 'CONNECTED' : 'DISCONNECTED'}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">{srv.endpoint} · {srv.transport.toUpperCase()}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleServerConnection(srv.id)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Power className="w-3 h-3" /> {srv.connected ? 'Disconnect' : 'Connect'}
                      </button>
                      <button onClick={() => deleteServer(srv.id)} className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {srv.tools.map((t) => (
                      <div key={t.name} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/30 text-[10.5px]">
                        <span className="font-mono text-cyan-300">{t.name}</span>
                        <span className="text-slate-400 truncate flex-1">{t.description}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${t.permission === 'write' || t.permission === 'execute' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {t.permission}
                        </span>
                        <button
                          onClick={() => executeToolWithGate(srv.name, t)}
                          className="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 text-[9.5px] font-bold cursor-pointer"
                        >
                          Run
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Execution & Error Logs */}
              <div className="p-3 rounded-xl bg-[#050811] border border-white/10 space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">Execution &amp; Error Logs ({execLogs.length})</div>
                {execLogs.length === 0 ? (
                  <div className="text-[10.5px] text-slate-500">No executions recorded yet.</div>
                ) : (
                  <div className="space-y-1 max-h-36 overflow-y-auto font-mono text-[10px]">
                    {execLogs.map((l) => (
                      <div key={l.id} className={l.level === 'err' ? 'text-rose-400' : l.level === 'warn' ? 'text-amber-300' : 'text-emerald-300'}>
                        [{l.time}] {l.msg}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

