export type ThemeId =
  | "claude-dark"
  | "chatgpt-dark"
  | "aurora"
  | "sakura"
  | "daylight";

export interface ThemeOption {
  id: ThemeId;
  label: string;
  dot: string;
  metaColor: string;
  desc: string;
}

export interface Attachment {
  id: string;
  type: "image" | "text";
  name: string;
  dataUrl?: string;
  text?: string;
}

export interface ToolTraceItem {
  tool: string;
  durationMs?: number;
  ok?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning?: string;
  images?: string[];
  files?: { name: string }[];
  meta?: string;
  toolTrace?: ToolTraceItem[];
  createdAt: number;
}

export interface ChatSession {
  id: string;
  title: string;
  model: string;
  persona: "kawaii" | "off";
  skill: string;
  activeMcps?: string[];
  agentic: boolean;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface SkillInfo {
  id: string;
  name: string;
  group?: string;
  description?: string;
  triggers?: string;
  systemPrompt?: string;
  updatedAt?: string;
}

export interface RemoteMcpInfo {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  hasAuthHeader?: boolean;
  updatedAt?: string;
}

export interface ScheduleItem {
  id: string;
  name?: string;
  taskType: string;
  dailyUtcHHMM?: string;
  intervalMinutes?: number;
  enabled?: boolean;
  lastStatus?: string;
  lastRunAt?: string;
}

export interface PublishPack {
  chapterNumber?: number | null;
  title?: string;
  tags?: string[];
  royalRoadHtml?: string;
  scribbleHubHtml?: string;
  inkstoneText?: string;
  announcementPost?: string;
  durationMs?: number;
}
