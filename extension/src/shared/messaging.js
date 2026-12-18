/** Helpers around `chrome.runtime` messaging so call sites stay declarative. */

/**
 * Fire-and-forget (or awaited) message to the service worker / other contexts.
 * Swallows the "receiving end does not exist" error that Chrome throws when no
 * listener is registered (e.g. popup closed).
 * @param {{ type: string, [key: string]: unknown }} message
 * @returns {Promise<unknown>}
 */
export async function sendMessage(message) {
  try {
    return await chrome.runtime.sendMessage(message);
  } catch {
    return undefined;
  }
}

/**
 * Register a message handler. The handler may return a value or a Promise; the
 * result is sent back as the response. Return `undefined` to ignore a message.
 * @param {(message: any, sender: chrome.runtime.MessageSender) => unknown} handler
 */
export function onMessage(handler) {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const result = handler(message, sender);
    if (result instanceof Promise) {
      result.then(sendResponse).catch((error) => sendResponse({ error: String(error) }));
      return true; // keep the channel open for the async response
    }
    if (result !== undefined) sendResponse(result);
    return false;
  });
}
