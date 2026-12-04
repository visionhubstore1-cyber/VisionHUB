
let isInitialized = false;
let currentCallback = null;

export const setupGoogleIdentity = (clientId, callback) => {
  const googleId = window.google?.accounts?.id;

  if (!googleId) return null;

  currentCallback = callback;

  if (!isInitialized) {
    googleId.initialize({
      client_id: clientId,
      callback: (response) => {
        currentCallback?.(response);
      },
    });

    isInitialized = true;
  }

  return googleId;
};

export const clearGoogleCallback = (callback) => {
  if (currentCallback === callback) {
    currentCallback = null;
  }
};
