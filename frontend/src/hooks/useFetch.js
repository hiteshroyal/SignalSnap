import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

/**
 * Generic data fetching hook with loading/error states
 */
export function useFetch(url, options = {}) {
  const { immediate = true, deps = [] } = options;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const fetch = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    try {
      const queryString = params
        ? '?' + new URLSearchParams(params).toString()
        : '';
      const res = await api.get(`${url}${queryString}`);
      setData(res.data);
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    if (immediate) fetch();
  }, [immediate, fetch, ...deps]);

  return { data, loading, error, refetch: fetch };
}

/**
 * Format large numbers with K/M suffixes
 */
export function useFormattedNumber(num) {
  if (num === null || num === undefined) return '—';
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}
