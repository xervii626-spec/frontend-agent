const TOKEN_KEY = "sd_agent_token";
const REFRESH_KEY = "sd_agent_refresh";
const AGENT_KEY = "sd_agent";
const REMEMBER_KEY = "sd_agent_remember";

export type StoredAgent = {
  id: number;
  username: string;
  displayName: string;
  role: "master_agent" | "sub_agent" | string;
  parentId: number | null;
  /** Sub-agent float credit (MMK). Null for masters. */
  balanceMmk?: string | null;
};

function store(remember: boolean): Storage {
  if (typeof window === "undefined") {
    throw new Error("auth storage is client-only");
  }
  return remember ? window.localStorage : window.sessionStorage;
}

function clearBoth() {
  if (typeof window === "undefined") return;
  for (const s of [window.localStorage, window.sessionStorage]) {
    s.removeItem(TOKEN_KEY);
    s.removeItem(REFRESH_KEY);
    s.removeItem(AGENT_KEY);
  }
  window.localStorage.removeItem(REMEMBER_KEY);
}

export function saveAuthSession(params: {
  accessToken: string;
  refreshToken: string;
  agent: StoredAgent;
  remember: boolean;
}) {
  clearBoth();
  const s = store(params.remember);
  s.setItem(TOKEN_KEY, params.accessToken);
  s.setItem(REFRESH_KEY, params.refreshToken);
  s.setItem(AGENT_KEY, JSON.stringify(params.agent));
  window.localStorage.setItem(REMEMBER_KEY, params.remember ? "1" : "0");
}

export function patchTokens(
  accessToken: string,
  refreshToken: string,
  remember: boolean,
) {
  const s = store(remember);
  s.setItem(TOKEN_KEY, accessToken);
  s.setItem(REFRESH_KEY, refreshToken);
}

export function loadAuthSession(): {
  accessToken: string;
  refreshToken: string | null;
  agent: StoredAgent;
  remember: boolean;
} | null {
  if (typeof window === "undefined") return null;
  const remember = window.localStorage.getItem(REMEMBER_KEY) === "1";
  const s = store(remember);
  const accessToken = s.getItem(TOKEN_KEY);
  const refreshToken = s.getItem(REFRESH_KEY);
  const raw = s.getItem(AGENT_KEY);
  if (!accessToken || !raw) return null;
  try {
    const agent = JSON.parse(raw) as StoredAgent;
    if (!agent?.id || !agent?.username) return null;
    return { accessToken, refreshToken, agent, remember };
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  clearBoth();
}
