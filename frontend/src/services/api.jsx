// Core fetch wrapper shared by every service.
// This is the exact `request` helper that used to live in App.jsx — same
// timeout, credentials, JSON handling, and error messages.

export const REQUEST_TIMEOUT_MS = 12000;

export async function request(pathname, options = {}) {
  const isFormData = options.body instanceof FormData;
  const controller = new AbortController();
  const timeoutID = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(pathname, {
      method: options.method || "GET",
      headers: isFormData
        ? { ...(options.headers || {}) }
        : {
            "Content-Type": "application/json",
            ...(options.headers || {}),
          },
      body: isFormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
      credentials: "include",
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("The request took too long. Please try again.");
    }
    throw new Error("We could not connect right now. Please try again.");
  } finally {
    window.clearTimeout(timeoutID);
  }

  const text = await response.text();
  const contentType = response.headers.get("content-type") || "";
  const isJSON = contentType.toLowerCase().includes("application/json");
  let data = null;

  if (text && isJSON) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON response from ${pathname}.`);
    }
  }

  if (!response.ok) {
    if (!isJSON && text) {
      throw new Error(`Expected JSON from ${pathname}, but received a non-JSON response.`);
    }
    throw new Error(data?.error || data?.message || text || `Request failed with status ${response.status}`);
  }

  if (text && !isJSON) {
    throw new Error(`Expected JSON from ${pathname}, but received a non-JSON response.`);
  }

  return data;
}
