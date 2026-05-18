/**
 * Cookie Utilities - SignalSnap
 * Safe, non-blocking cookie management with error handling.
 */

/**
 * Set a cookie safely
 * @param {string} name 
 * @param {string} value 
 * @param {number} days 
 */
export const setCookie = (name, value, days = 7) => {
  try {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    const expires = "; expires=" + date.toUTCString();
    document.cookie = name + "=" + (value || "") + expires + "; path=/; SameSite=Lax";
  } catch (err) {
    console.error(`Failed to set cookie ${name}:`, err);
  }
};

/**
 * Get a cookie safely
 * @param {string} name 
 * @returns {string|null}
 */
export const getCookie = (name) => {
  try {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
  } catch (err) {
    console.error(`Failed to get cookie ${name}:`, err);
  }
  return null;
};

/**
 * Delete a cookie safely
 * @param {string} name 
 */
export const deleteCookie = (name) => {
  try {
    document.cookie = name + '=; Max-Age=-99999999; path=/;';
  } catch (err) {
    console.error(`Failed to delete cookie ${name}:`, err);
  }
};

/**
 * Generate a unique session ID
 * @returns {string}
 */
export const generateSessionId = () => {
  return 'ss_sid_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};
