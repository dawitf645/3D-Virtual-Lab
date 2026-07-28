/**
 * Security & Performance Utilities for 3D Virtual Lab
 * Enterprise-Grade Level 3 Security Specifications
 */

/**
 * HTML Entity Escaping to prevent Cross-Site Scripting (XSS) attacks in chat & user input
 */
export function sanitizeText(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Client-Side Debounce function to prevent rapid API invocation or slider spam
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return function (...args: Parameters<T>) {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      func(...args);
    }, wait);
  };
}

/**
 * Client-Side Throttle function to cap high-frequency events (e.g., slider drags, resize)
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return function (...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}

/**
 * Validate numeric input range safely
 */
export function clampValue(val: number, min: number, max: number, fallback = min): number {
  if (typeof val !== 'number' || isNaN(val)) return fallback;
  return Math.min(Math.max(val, min), max);
}
