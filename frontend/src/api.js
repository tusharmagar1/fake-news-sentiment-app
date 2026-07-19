const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

async function handle(res) {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || JSON.stringify(body);
    } catch (_) {
      /* ignore parse failure */
    }
    throw new Error(detail);
  }
  return res.json();
}

export async function analyzeText({ title, content, explain = true }) {
  const res = await fetch(`${API_BASE}/analyze/text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, content, explain }),
  });
  return handle(res);
}

export async function analyzeUrl({ url, explain = true }) {
  const res = await fetch(`${API_BASE}/analyze/url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, explain }),
  });
  return handle(res);
}

export async function analyzeCsv(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/analyze/csv`, {
    method: "POST",
    body: formData,
  });
  return handle(res);
}

export function sampleCsvUrl() {
  return `${API_BASE}/sample-csv`;
}

export async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch (_) {
    return false;
  }
}
