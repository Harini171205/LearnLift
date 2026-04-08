// Helper functions wrapping AuthContext for use outside React components
export const getStoredSession = () => {
  try {
    return JSON.parse(window.localStorage.getItem("learnlift-auth") || "null");
  } catch (_) {
    return null;
  }
};

export const getStoredToken = () => getStoredSession()?.token || null;

export const getStoredUser = () => getStoredSession()?.user || null;
