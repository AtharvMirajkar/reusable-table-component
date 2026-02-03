"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useCallback, useMemo } from "react";
import { TableState, UseTableStateOptions } from "@/types/table";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export function useTableState(options: UseTableStateOptions = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    initialState = {},
    pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  } = options;

  // Read state from URL params
  const state = useMemo<TableState>(() => {
    const page = parseInt(searchParams.get("page") || String(initialState.page || DEFAULT_PAGE), 10);
    const limit = parseInt(
      searchParams.get("limit") || String(initialState.limit || DEFAULT_LIMIT),
      10
    );
    const search = searchParams.get("search") || initialState.search || "";
    const sort_by = searchParams.get("sort_by") || initialState.sort_by || undefined;
    const sort_order = (searchParams.get("sort_order") as "asc" | "desc") || initialState.sort_order || undefined;

    // Extract custom filter values from URL
    const customFilters: Record<string, any> = {};
    searchParams.forEach((value, key) => {
      if (!["page", "limit", "search", "sort_by", "sort_order"].includes(key)) {
        customFilters[key] = value;
      }
    });

    return {
      page: isNaN(page) ? DEFAULT_PAGE : page,
      limit: isNaN(limit) ? DEFAULT_LIMIT : limit,
      search,
      sort_by,
      sort_order,
      ...customFilters,
    };
  }, [searchParams, initialState]);

  // Update URL params
  const updateState = useCallback(
    (updates: Partial<TableState>) => {
      const params = new URLSearchParams(searchParams.toString());

      // Update standard params
      if (updates.page !== undefined) {
        if (updates.page === DEFAULT_PAGE) {
          params.delete("page");
        } else {
          params.set("page", String(updates.page));
        }
      }

      if (updates.limit !== undefined) {
        if (updates.limit === DEFAULT_LIMIT) {
          params.delete("limit");
        } else {
          params.set("limit", String(updates.limit));
        }
      }

      if (updates.search !== undefined) {
        if (updates.search === "") {
          params.delete("search");
        } else {
          params.set("search", updates.search);
        }
      }

      if (updates.sort_by !== undefined) {
        if (updates.sort_by === "") {
          params.delete("sort_by");
        } else {
          params.set("sort_by", updates.sort_by);
        }
      }

      if (updates.sort_order !== undefined) {
        if (updates.sort_order === "") {
          params.delete("sort_order");
        } else {
          params.set("sort_order", updates.sort_order);
        }
      }

      // Update custom filter params
      Object.keys(updates).forEach((key) => {
        if (!["page", "limit", "search", "sort_by", "sort_order"].includes(key)) {
          const value = updates[key];
          if (value === undefined || value === null || value === "") {
            params.delete(key);
          } else {
            params.set(key, String(value));
          }
        }
      });

      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  const setPage = useCallback(
    (page: number) => {
      updateState({ page });
    },
    [updateState]
  );

  const setLimit = useCallback(
    (limit: number) => {
      updateState({ limit, page: 1 }); // Reset to first page when changing limit
    },
    [updateState]
  );

  const setSearch = useCallback(
    (search: string) => {
      updateState({ search, page: 1 }); // Reset to first page when searching
    },
    [updateState]
  );

  const setSorting = useCallback(
    (sort_by?: string, sort_order?: "asc" | "desc") => {
      updateState({ sort_by, sort_order });
    },
    [updateState]
  );

  const setFilter = useCallback(
    (key: string, value: any) => {
      updateState({ [key]: value, page: 1 });
    },
    [updateState]
  );

  const resetFilters = useCallback(() => {
    const params = new URLSearchParams();
    router.push(pathname);
  }, [router, pathname]);

  return {
    state,
    setPage,
    setLimit,
    setSearch,
    setSorting,
    setFilter,
    updateState,
    resetFilters,
    pageSizeOptions,
  };
}

