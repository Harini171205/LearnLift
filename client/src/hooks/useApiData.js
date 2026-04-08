import { useEffect, useState } from "react";

export const useApiData = (fetcher, deps = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        const response = await fetcher();
        setData(response?.data ?? response);
      } catch (err) {
        setError(err.message || "Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    run();
  }, deps);

  return { data, loading, error, setData, setError };
};
