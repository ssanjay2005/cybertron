const API_BASE = process.env.REACT_APP_API_BASE_URL?.replace(/\/+$/, "");

async function post(endpoint, options) {
  if (!API_BASE) {
    throw new Error("Registration service is not configured.");
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, { method: "POST", ...options });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Cannot reach the registration service. Please try again.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || typeof data !== "object") {
    throw new Error(data?.error || `Registration service returned an unexpected response (HTTP ${response.status}).`);
  }
  return data;
}

export function postJSON(endpoint, data, signal) {
  return post(endpoint, {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal,
  });
}

export function postForm(endpoint, formData) {
  return post(endpoint, { body: formData });
}
