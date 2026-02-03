"use client";

import { useQuery } from "@tanstack/react-query";
import { TableState, TableResponse, TableQueryOptions } from "@/types/table";

export function useTableQuery<T>({
  fetchData,
  state,
  enabled = true,
}: TableQueryOptions<T>) {
  return useQuery<TableResponse<T>>({
    queryKey: ["table-data", state],
    queryFn: () => fetchData(state),
    enabled,
    staleTime: 30000, // Consider data fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
  });
}

