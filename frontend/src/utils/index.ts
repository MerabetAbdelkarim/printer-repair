export function getToken(): string | null {
  return localStorage.getItem("auth_token");
}

export function setToken(token: string): void {
  localStorage.setItem("auth_token", token);
}

export function removeToken(): void {
  localStorage.removeItem("auth_token");
}

export function isAuthenticated(): boolean {
  const token = getToken();
  if (!token) return false;

  try {
    const payload = JSON.parse(atob(token.split(".")[1] ?? ""));
    const exp = payload.exp as number | undefined;
    if (exp && Date.now() >= exp * 1000) {
      removeToken();
      return false;
    }
    return true;
  } catch {
    removeToken();
    return false;
  }
}
