import { ColumnDef, Table as TanStackTable } from "@tanstack/react-table";
import { ReactNode } from "react";

export interface TableState {
  page: number;
  limit: number;
  search: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  [key: string]: any; // For custom filters
}

export interface TableResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ServerDataTableProps<T> {
  columns: ColumnDef<T>[];
  fetchData: (state: TableState) => Promise<TableResponse<T>>;
  customFilters?: ReactNode;
  enableColumnVisibility?: boolean;
  enableRowSelection?: boolean;
  enableExpandableRows?: boolean;
  getRowId?: (row: T) => string;
  renderExpandedRow?: (row: T) => ReactNode;
  onBulkAction?: (selectedRows: T[]) => void;
  bulkActionLabel?: string;
  initialState?: Partial<TableState>;
  pageSizeOptions?: number[];
}

export interface UseTableStateOptions {
  initialState?: Partial<TableState>;
  pageSizeOptions?: number[];
}

export interface TableQueryOptions<T> {
  fetchData: (state: TableState) => Promise<TableResponse<T>>;
  state: TableState;
  enabled?: boolean;
}

