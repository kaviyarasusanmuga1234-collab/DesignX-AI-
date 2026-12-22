export type OpenSourceModelCategory =
  | 'image-gen'
  | 'image-edit'
  | 'bg-removal'
  | 'video-gen'
  | '3d-gen'
  | 'upscale'
  | 'audio'
  | 'assistant';

export type ModelExecutionMode = 'local-ollama' | 'comfyui' | 'huggingface' | 'studio-cloud';

export interface OpenSourceModelEntry {
  id: string;
  name: string;
  provider: string;
  category: OpenSourceModelCategory;
  hfRepo: string;
  license: string;
  vramGb: number;
  description: string;
  modes: ('t2i' | 'i2i' | 't2v' | 'i2v' | '3d' | 'upscale' | 'remove-bg' | 'audio' | 'chat' | 'code')[];
  recommendedRuntime: ModelExecutionMode;
  pullCommand: string;
  tags: string[];
  defaultSteps?: number;
  defaultGuidance?: number;
  featured?: boolean;
}

export interface ModelGenerationHistoryItem {
  id: string;
  modelId: string;
  modelName: string;
  category: OpenSourceModelCategory;
  mode: string;
  prompt: string;
  runtime: ModelExecutionMode;
  device: 'GPU' | 'CPU';
  createdAt: string;
  status: 'success' | 'error';
  outputType: 'image' | 'text' | 'model3d' | 'audio' | 'video';
  outputText?: string;
  outputUrl?: string;
  model3dShape?: 'torus-knot' | 'cube' | 'sphere' | 'pyramid' | 'cylinder' | 'ring' | 'icosahedron' | 'laptop' | 'phone';
  errorMessage?: string;
}

export interface ModelHubConfig {
  defaultRuntime: ModelExecutionMode;
  device: 'GPU' | 'CPU';
  ollamaUrl: string;
  comfyuiUrl: string;
  hfEndpoint: string;
  favoriteModelIds: string[];
  activeByCategory: Partial<Record<OpenSourceModelCategory, string>>;
}

export const MODEL_CATEGORY_META: {
  id: OpenSourceModelCategory;
  label: string;
  shortLabel: string;
  accent: string;
}[] = [
  { id: 'image-gen', label: 'Image Generation', shortLabel: 'Image Gen', accent: '#8B5CF6' },
  { id: 'image-edit', label: 'Image Editing', shortLabel: 'Image Edit', accent: '#EC4899' },
  { id: 'bg-removal', label: 'Background Removal', shortLabel: 'BG Remove', accent: '#10B981' },
  { id: 'video-gen', label: 'Video Generation', shortLabel: 'Video Gen', accent: '#F59E0B' },
  { id: '3d-gen', label: '3D Generation', shortLabel: '3D Gen', accent: '#06B6D4' },
  { id: 'upscale', label: 'AI Upscaling', shortLabel: 'Upscale', accent: '#3B82F6' },
  { id: 'audio', label: 'AI Audio & Voice', shortLabel: 'Audio', accent: '#A855F7' },
  { id: 'assistant', label: 'AI Design Assistant', shortLabel: 'Assistant', accent: '#22D3EE' },
];

export const OPEN_SOURCE_MODELS_CATALOG: OpenSourceModelEntry[] = [
  // FEATURED USER-REQUESTED AGENTS & VIDEO REPOS
  {
    id: 'langchain-agent',
    name: 'LangChain Agent Controller',
    provider: 'langchain-ai',
    category: 'assistant',
    hfRepo: 'langchain-ai/langchain',
    license: 'MIT',
    vramGb: 0,
    description: 'Orchestrates tool-calling AI agents to inspect, style, animate, and control every canvas component (github.com/langchain-ai/langchain).',
    modes: ['chat', 'code'],
    recommendedRuntime: 'studio-cloud',
    pullCommand: 'git clone https://github.com/langchain-ai/langchain.git',
    tags: ['agent', 'tools', 'components', 'github'],
    featured: true,
  },
  {
    id: 'qwen25-math-bucket',
    name: 'Qwen2.5-Math-1.5B-bucket',
    provider: 'Qwen / Offline Agent',
    category: 'assistant',
    hfRepo: 'Qwen/Qwen2.5-Math-1.5B-Instruct',
    license: 'Apache 2.0',
    vramGb: 2,
    description: 'Compact offline reasoning & image-prompting agent engineered for fast local CPU/GPU layout math, sizing, and visual prompt crafting.',
    modes: ['chat', 'code', 't2i'],
    recommendedRuntime: 'local-ollama',
    pullCommand: 'ollama pull qwen2.5:1.5b',
    tags: ['offline', 'fast', 'image-prompt', 'math'],
    featured: true,
  },
  {
    id: 'open-sora',
    name: 'Open-Sora Video Engine',
    provider: 'HPC-AI Tech',
    category: 'video-gen',
    hfRepo: 'hpcaitech/Open-Sora',
    license: 'Apache 2.0',
    vramGb: 16,
    description: 'Open-source cinematic video generation framework for hero loops, UI promos, and motion backgrounds (github.com/hpcaitech/Open-Sora).',
    modes: ['t2v', 'i2v'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'git clone https://github.com/hpcaitech/Open-Sora.git',
    tags: ['open-sora', 'video', 'github', 't2v'],
    defaultSteps: 30,
    featured: true,
  },
  // IMAGE GENERATION
  {
    id: 'flux-schnell',
    name: 'FLUX.1 [schnell]',
    provider: 'Black Forest Labs',
    category: 'image-gen',
    hfRepo: 'black-forest-labs/FLUX.1-schnell',
    license: 'Apache 2.0',
    vramGb: 12,
    description: 'Fast 4-step open-weight text-to-image model with sharp typography and clean composition.',
    modes: ['t2i', 'i2i'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download black-forest-labs/FLUX.1-schnell',
    tags: ['fast', 'typography', 'photoreal'],
    defaultSteps: 4,
    defaultGuidance: 3.5,
    featured: true,
  },
  {
    id: 'flux-dev',
    name: 'FLUX.1 [dev]',
    provider: 'Black Forest Labs',
    category: 'image-gen',
    hfRepo: 'black-forest-labs/FLUX.1-dev',
    license: 'FLUX Non-Commercial',
    vramGb: 16,
    description: 'High-detail rectified flow transformer for editorial posters, hero visuals, and product renders.',
    modes: ['t2i', 'i2i'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download black-forest-labs/FLUX.1-dev',
    tags: ['editorial', 'product', 'high-detail'],
    defaultSteps: 28,
    defaultGuidance: 3.5,
  },
  {
    id: 'sdxl-base',
    name: 'Stable Diffusion XL 1.0',
    provider: 'Stability AI',
    category: 'image-gen',
    hfRepo: 'stabilityai/stable-diffusion-xl-base-1.0',
    license: 'OpenRAIL++',
    vramGb: 8,
    description: 'Widely supported 1024×1024 diffusion foundation with rich LoRA and ControlNet ecosystem.',
    modes: ['t2i', 'i2i'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download stabilityai/stable-diffusion-xl-base-1.0',
    tags: ['lora', 'ecosystem', '1024px'],
    defaultSteps: 30,
    defaultGuidance: 7.0,
    featured: true,
  },
  {
    id: 'sd-3-5-large',
    name: 'Stable Diffusion 3.5 Large',
    provider: 'Stability AI',
    category: 'image-gen',
    hfRepo: 'stabilityai/stable-diffusion-3.5-large',
    license: 'Stability Community',
    vramGb: 16,
    description: 'MMDiT architecture excelling at multi-subject prompt adherence, UI mockups, and lighting.',
    modes: ['t2i', 'i2i'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'huggingface-cli download stabilityai/stable-diffusion-3.5-large',
    tags: ['mmdit', 'lighting', 'diverse-styles'],
    defaultSteps: 28,
    defaultGuidance: 4.5,
  },
  {
    id: 'kandinsky-3',
    name: 'Kandinsky 3.0',
    provider: 'AI Forever',
    category: 'image-gen',
    hfRepo: 'kandinsky-community/kandinsky-3',
    license: 'Apache 2.0',
    vramGb: 10,
    description: 'Expressive multilingual diffusion model great for illustrations, posters, and artistic visuals.',
    modes: ['t2i', 'i2i'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'huggingface-cli download kandinsky-community/kandinsky-3',
    tags: ['artistic', 'multilingual', 'illustration'],
    defaultSteps: 25,
    defaultGuidance: 5.0,
  },
  {
    id: 'comfyui-workflow',
    name: 'ComfyUI Node Workflow',
    provider: 'Comfy Org',
    category: 'image-gen',
    hfRepo: 'comfyanonymous/ComfyUI',
    license: 'GPL-3.0',
    vramGb: 6,
    description: 'Connect your local ComfyUI server (default :8188) to execute custom node graphs directly.',
    modes: ['t2i', 'i2i', 't2v', 'i2v'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'git clone https://github.com/comfyanonymous/ComfyUI && python main.py',
    tags: ['workflows', 'nodes', 'local'],
    defaultSteps: 20,
    defaultGuidance: 6.5,
    featured: true,
  },

  // IMAGE EDITING
  {
    id: 'flux-kontext',
    name: 'FLUX Kontext',
    provider: 'Black Forest Labs',
    category: 'image-edit',
    hfRepo: 'black-forest-labs/FLUX.1-Kontext-dev',
    license: 'FLUX Non-Commercial',
    vramGb: 16,
    description: 'Context-aware instruction editing keeping subject identity, typography, and layout intact.',
    modes: ['i2i'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download black-forest-labs/FLUX.1-Kontext-dev',
    tags: ['in-context', 'identity', 'restyle'],
    defaultSteps: 24,
    defaultGuidance: 3.5,
    featured: true,
  },
  {
    id: 'instruct-pix2pix',
    name: 'InstructPix2Pix',
    provider: 'Timothy Brooks',
    category: 'image-edit',
    hfRepo: 'timbrooks/instruct-pix2pix',
    license: 'MIT',
    vramGb: 6,
    description: 'Direct natural-language photo editing: change seasons, lighting, styles, or objects.',
    modes: ['i2i'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'huggingface-cli download timbrooks/instruct-pix2pix',
    tags: ['fast-edit', 'prompt-edit'],
    defaultSteps: 20,
    defaultGuidance: 7.5,
  },
  {
    id: 'controlnet-union',
    name: 'ControlNet Union',
    provider: 'Xinsir / lllyasviel',
    category: 'image-edit',
    hfRepo: 'xinsir/controlnet-union-sdxl-1.0',
    license: 'Apache 2.0',
    vramGb: 8,
    description: 'Guide generation with wireframes, canny edges, depth maps, pose skeletons, and UI sketches.',
    modes: ['i2i'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download xinsir/controlnet-union-sdxl-1.0',
    tags: ['depth', 'canny', 'wireframe'],
  },
  {
    id: 'ip-adapter',
    name: 'IP-Adapter Plus',
    provider: 'Tencent AI Lab',
    category: 'image-edit',
    hfRepo: 'h94/IP-Adapter',
    license: 'Apache 2.0',
    vramGb: 4,
    description: 'Transfer brand colors, visual style, and character identity from reference images.',
    modes: ['i2i'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download h94/IP-Adapter',
    tags: ['style-transfer', 'reference'],
  },
  {
    id: 'sam-2',
    name: 'Segment Anything 2 (SAM 2)',
    provider: 'Meta AI',
    category: 'image-edit',
    hfRepo: 'facebook/sam2-hiera-large',
    license: 'Apache 2.0',
    vramGb: 4,
    description: 'Zero-shot object and UI region segmentation for precision masking and layer extraction.',
    modes: ['i2i', 'remove-bg'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download facebook/sam2-hiera-large',
    tags: ['masking', 'segmentation'],
  },
  {
    id: 'lama-inpaint',
    name: 'LaMa Inpainting',
    provider: 'Samsung AI',
    category: 'image-edit',
    hfRepo: 'advimman/lama',
    license: 'Apache 2.0',
    vramGb: 2,
    description: 'Resolution-robust object removal and seamless background reconstruction.',
    modes: ['i2i'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'pip install simple-lama-inpainting',
    tags: ['erase', 'cleanup', 'inpaint'],
  },

  // BACKGROUND REMOVAL
  {
    id: 'rmbg-2',
    name: 'RMBG-2.0',
    provider: 'BRIA AI',
    category: 'bg-removal',
    hfRepo: 'briaai/RMBG-2.0',
    license: 'CC BY-NC 4.0',
    vramGb: 2,
    description: 'Studio-grade cutout model preserving hair, glass edges, and fine product silhouettes.',
    modes: ['remove-bg'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'huggingface-cli download briaai/RMBG-2.0',
    tags: ['cutout', 'ecommerce', 'hair'],
    featured: true,
  },
  {
    id: 'birefnet',
    name: 'BiRefNet',
    provider: 'ZhengPeng7',
    category: 'bg-removal',
    hfRepo: 'ZhengPeng7/BiRefNet',
    license: 'MIT',
    vramGb: 3,
    description: 'Bilateral reference network for high-resolution commercial-safe foreground segmentation.',
    modes: ['remove-bg'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download ZhengPeng7/BiRefNet',
    tags: ['mit', 'commercial-safe', 'hd'],
  },
  {
    id: 'u2-net',
    name: 'U2-Net',
    provider: 'Xuebin Qin',
    category: 'bg-removal',
    hfRepo: 'xuebinqin/U-2-Net',
    license: 'Apache 2.0',
    vramGb: 1,
    description: 'Ultra-lightweight CPU-friendly salient object detector for instant background removal.',
    modes: ['remove-bg'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'pip install rembg[cpu]',
    tags: ['lightweight', 'cpu', 'fast'],
  },

  // VIDEO GENERATION
  {
    id: 'wan-2-2',
    name: 'Wan 2.2',
    provider: 'Alibaba Tongyi',
    category: 'video-gen',
    hfRepo: 'Wan-AI/Wan2.2-T2V-A14B',
    license: 'Apache 2.0',
    vramGb: 24,
    description: 'Open-source cinematic text-to-video and image-to-video generator with smooth camera motion.',
    modes: ['t2v', 'i2v'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download Wan-AI/Wan2.2-T2V-A14B',
    tags: ['cinematic', 't2v', 'i2v'],
    defaultSteps: 30,
    featured: true,
  },
  {
    id: 'hunyuan-video',
    name: 'HunyuanVideo',
    provider: 'Tencent',
    category: 'video-gen',
    hfRepo: 'tencent/HunyuanVideo',
    license: 'Tencent Community',
    vramGb: 24,
    description: 'High-consistency motion synthesis ideal for hero loops, product reveals, and background video.',
    modes: ['t2v', 'i2v'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download tencent/HunyuanVideo',
    tags: ['motion', 'hero-loop'],
    defaultSteps: 30,
  },
  {
    id: 'ltx-video',
    name: 'LTX-Video',
    provider: 'Lightricks',
    category: 'video-gen',
    hfRepo: 'Lightricks/LTX-Video',
    license: 'Apache 2.0',
    vramGb: 12,
    description: 'Real-time speed open video transformer suitable for consumer GPUs and rapid storyboarding.',
    modes: ['t2v', 'i2v'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download Lightricks/LTX-Video',
    tags: ['fast', '12gb-vram'],
    defaultSteps: 25,
  },
  {
    id: 'cogvideox',
    name: 'CogVideoX-5B',
    provider: 'THUDM',
    category: 'video-gen',
    hfRepo: 'THUDM/CogVideoX-5b',
    license: 'Apache 2.0',
    vramGb: 14,
    description: 'Balanced 5B open video diffusion model for UI demos, promo clips, and motion backgrounds.',
    modes: ['t2v', 'i2v'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'huggingface-cli download THUDM/CogVideoX-5b',
    tags: ['balanced', 'apache-2'],
    defaultSteps: 30,
  },
  {
    id: 'animatediff',
    name: 'AnimateDiff v3',
    provider: 'guoyww',
    category: 'video-gen',
    hfRepo: 'guoyww/animatediff-motion-adapter-v1-5-3',
    license: 'Apache 2.0',
    vramGb: 6,
    description: 'Lightweight motion adapter turning static SD/SDXL frames into looping GIFs & animations.',
    modes: ['t2v', 'i2v'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download guoyww/animatediff-motion-adapter-v1-5-3',
    tags: ['gif', 'loop', 'low-vram'],
  },

  // 3D GENERATION
  {
    id: 'trellis',
    name: 'TRELLIS',
    provider: 'Microsoft Research',
    category: '3d-gen',
    hfRepo: 'microsoft/TRELLIS-image-large',
    license: 'MIT',
    vramGb: 16,
    description: 'Structured 3D latents creating textured GLB meshes, radiance fields, and Gaussian splats.',
    modes: ['3d'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download microsoft/TRELLIS-image-large',
    tags: ['glb', 'textured', 'splat'],
    featured: true,
  },
  {
    id: 'hunyuan-3d',
    name: 'Hunyuan3D-2',
    provider: 'Tencent',
    category: '3d-gen',
    hfRepo: 'tencent/Hunyuan3D-2',
    license: 'Tencent Community',
    vramGb: 12,
    description: 'High-resolution shape + PBR texture synthesis for product mockups and hero 3D props.',
    modes: ['3d'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download tencent/Hunyuan3D-2',
    tags: ['pbr', 'product-3d'],
  },
  {
    id: 'triposr',
    name: 'TripoSR',
    provider: 'Stability AI / Tripo',
    category: '3d-gen',
    hfRepo: 'stabilityai/TripoSR',
    license: 'MIT',
    vramGb: 6,
    description: 'Sub-second single-image to 3D mesh reconstruction ideal for rapid prototyping.',
    modes: ['3d'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'huggingface-cli download stabilityai/TripoSR',
    tags: ['fast', 'single-image'],
  },
  {
    id: 'instantmesh',
    name: 'InstantMesh',
    provider: 'Tencent ARC',
    category: '3d-gen',
    hfRepo: 'TencentARC/InstantMesh',
    license: 'Apache 2.0',
    vramGb: 10,
    description: 'Multi-view diffusion + sparse-view large reconstruction model producing clean 3D assets.',
    modes: ['3d'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download TencentARC/InstantMesh',
    tags: ['multi-view', 'mesh'],
  },

  // AI UPSCALING
  {
    id: 'real-esrgan',
    name: 'Real-ESRGAN x4',
    provider: 'Xintao Wang',
    category: 'upscale',
    hfRepo: 'ai-forever/Real-ESRGAN',
    license: 'BSD-3-Clause',
    vramGb: 2,
    description: 'Crisp 2x/4x image and poster upscaling for print-ready graphics and screenshots.',
    modes: ['upscale'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'pip install realesrgan',
    tags: ['4x', 'fast', 'print'],
    featured: true,
  },
  {
    id: 'swinir',
    name: 'SwinIR',
    provider: 'Jingyun Liang',
    category: 'upscale',
    hfRepo: 'caidas/swin2SR-classical-sr-x4-64',
    license: 'Apache 2.0',
    vramGb: 3,
    description: 'Transformer super-resolution excelling at sharp UI lines, icons, and JPEG denoising.',
    modes: ['upscale'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'huggingface-cli download caidas/swin2SR-classical-sr-x4-64',
    tags: ['denoise', 'ui-sharp'],
  },
  {
    id: 'supir',
    name: 'SUPIR',
    provider: 'Fanghua Yu',
    category: 'upscale',
    hfRepo: 'camenduru/SUPIR',
    license: 'Non-Commercial',
    vramGb: 16,
    description: 'Generative photo restoration recovering micro-textures in blurry low-res photography.',
    modes: ['upscale'],
    recommendedRuntime: 'comfyui',
    pullCommand: 'huggingface-cli download camenduru/SUPIR',
    tags: ['restore', 'photoreal'],
  },

  // AI AUDIO
  {
    id: 'whisper-large-v3',
    name: 'Whisper Large v3 Turbo',
    provider: 'OpenAI',
    category: 'audio',
    hfRepo: 'openai/whisper-large-v3-turbo',
    license: 'MIT',
    vramGb: 4,
    description: 'Multilingual speech-to-text supporting Tamil, English, and 95+ languages for voice commands.',
    modes: ['audio'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'pip install openai-whisper',
    tags: ['stt', 'tamil', 'voice'],
    featured: true,
  },
  {
    id: 'xtts-v2',
    name: 'XTTS-v2',
    provider: 'Coqui',
    category: 'audio',
    hfRepo: 'coqui/XTTS-v2',
    license: 'CPML',
    vramGb: 4,
    description: 'Expressive multilingual voice cloning and narration for product demos & reels.',
    modes: ['audio'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'pip install TTS',
    tags: ['tts', 'narration'],
  },
  {
    id: 'kokoro-tts',
    name: 'Kokoro-82M TTS',
    provider: 'hexgrad',
    category: 'audio',
    hfRepo: 'hexgrad/Kokoro-82M',
    license: 'Apache 2.0',
    vramGb: 1,
    description: 'Ultra-fast 82M local text-to-speech running smoothly even on CPU.',
    modes: ['audio'],
    recommendedRuntime: 'local-ollama',
    pullCommand: 'pip install kokoro soundfile',
    tags: ['cpu', 'fast-tts', 'apache-2'],
  },
  {
    id: 'musicgen',
    name: 'MusicGen Stereo',
    provider: 'Meta AudioCraft',
    category: 'audio',
    hfRepo: 'facebook/musicgen-stereo-medium',
    license: 'CC-BY-NC 4.0',
    vramGb: 8,
    description: 'Generate custom background soundtracks from text prompts for interactive prototypes.',
    modes: ['audio'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'pip install audiocraft',
    tags: ['music', 'soundtrack'],
  },
  {
    id: 'audiocraft',
    name: 'AudioCraft / AudioGen',
    provider: 'Meta AI',
    category: 'audio',
    hfRepo: 'facebook/audiogen-medium',
    license: 'CC-BY-NC 4.0',
    vramGb: 6,
    description: 'Generate UI clicks, whooshes, ambience, and custom sound effects on demand.',
    modes: ['audio'],
    recommendedRuntime: 'huggingface',
    pullCommand: 'pip install audiocraft',
    tags: ['sfx', 'ambience'],
  },

  // AI DESIGN ASSISTANT
  {
    id: 'qwen2-5-coder',
    name: 'Qwen2.5-Coder 14B',
    provider: 'Alibaba Qwen',
    category: 'assistant',
    hfRepo: 'Qwen/Qwen2.5-Coder-14B-Instruct',
    license: 'Apache 2.0',
    vramGb: 10,
    description: 'Top open-source code assistant for React, Tailwind, CSS animations, and layout generation.',
    modes: ['chat', 'code'],
    recommendedRuntime: 'local-ollama',
    pullCommand: 'ollama pull qwen2.5-coder:14b',
    tags: ['code', 'react', 'ollama'],
    featured: true,
  },
  {
    id: 'deepseek-coder',
    name: 'DeepSeek-Coder V2',
    provider: 'DeepSeek',
    category: 'assistant',
    hfRepo: 'deepseek-ai/DeepSeek-Coder-V2-Lite-Instruct',
    license: 'MIT',
    vramGb: 10,
    description: 'Strong multi-file UI refactoring, bug fixing, and responsive CSS conversion engine.',
    modes: ['chat', 'code'],
    recommendedRuntime: 'local-ollama',
    pullCommand: 'ollama pull deepseek-coder-v2',
    tags: ['refactor', 'css', 'ollama'],
  },
  {
    id: 'qwen3',
    name: 'Qwen3 8B',
    provider: 'Alibaba Qwen',
    category: 'assistant',
    hfRepo: 'Qwen/Qwen3-8B',
    license: 'Apache 2.0',
    vramGb: 6,
    description: 'Multilingual reasoning assistant (Tamil & English) for design copy, UX audits, and structure.',
    modes: ['chat', 'code'],
    recommendedRuntime: 'local-ollama',
    pullCommand: 'ollama pull qwen3:8b',
    tags: ['tamil', 'reasoning', 'ollama'],
    featured: true,
  },
  {
    id: 'llama-3-3',
    name: 'Llama 3.3',
    provider: 'Meta AI',
    category: 'assistant',
    hfRepo: 'meta-llama/Llama-3.3-70B-Instruct',
    license: 'Llama 3.3 Community',
    vramGb: 8,
    description: 'Balanced creative writing, UX storytelling, and layout assistant (also available as Llama 3.2 3B).',
    modes: ['chat', 'code'],
    recommendedRuntime: 'local-ollama',
    pullCommand: 'ollama pull llama3.2',
    tags: ['creative', 'ux-copy', 'ollama'],
  },
];

export const MODEL_HUB_CONFIG_KEY = 'designx_model_hub_config_v1';
export const MODEL_HUB_HISTORY_KEY = 'designx_model_hub_history_v1';

export const DEFAULT_MODEL_HUB_CONFIG: ModelHubConfig = {
  defaultRuntime: 'studio-cloud',
  device: 'GPU',
  ollamaUrl: 'http://localhost:11434',
  comfyuiUrl: 'http://localhost:8188',
  hfEndpoint: 'https://api-inference.huggingface.co',
  favoriteModelIds: ['flux-schnell', 'trellis', 'qwen2-5-coder', 'rmbg-2'],
  activeByCategory: {
    'image-gen': 'flux-schnell',
    'image-edit': 'flux-kontext',
    'bg-removal': 'rmbg-2',
    'video-gen': 'wan-2-2',
    '3d-gen': 'trellis',
    upscale: 'real-esrgan',
    audio: 'whisper-large-v3',
    assistant: 'qwen2-5-coder',
  },
};

export function loadModelHubConfig(): ModelHubConfig {
  try {
    const raw = localStorage.getItem(MODEL_HUB_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ModelHubConfig>;
      return {
        ...DEFAULT_MODEL_HUB_CONFIG,
        ...parsed,
        activeByCategory: {
          ...DEFAULT_MODEL_HUB_CONFIG.activeByCategory,
          ...(parsed.activeByCategory || {}),
        },
        favoriteModelIds: Array.isArray(parsed.favoriteModelIds)
          ? parsed.favoriteModelIds
          : DEFAULT_MODEL_HUB_CONFIG.favoriteModelIds,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_MODEL_HUB_CONFIG;
}

export function saveModelHubConfig(cfg: ModelHubConfig): void {
  try {
    localStorage.setItem(MODEL_HUB_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function loadModelHubHistory(): ModelGenerationHistoryItem[] {
  try {
    const raw = localStorage.getItem(MODEL_HUB_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.slice(0, 60);
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveModelHubHistory(items: ModelGenerationHistoryItem[]): void {
  try {
    localStorage.setItem(MODEL_HUB_HISTORY_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore storage errors
  }
}
