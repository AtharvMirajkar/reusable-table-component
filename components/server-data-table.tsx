"use client";

import { useMemo, useState, useEffect } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { ServerPagination } from "@/components/server-pagination";
import { useTableState } from "@/hooks/use-table-state";
import { useTableQuery } from "@/hooks/use-table-query";
import { useDebounce } from "@/hooks/use-debounce";
import { ServerDataTableProps, TableState } from "@/types/table";
import { RefreshCw, Search, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function ServerDataTable<T>({
  columns,
  fetchData,
  customFilters,
  enableColumnVisibility = false,
  enableRowSelection = false,
  enableExpandableRows = false,
  getRowId,
  renderExpandedRow,
  onBulkAction,
  bulkActionLabel = "Bulk Actions",
  initialState,
  pageSizeOptions,
}: ServerDataTableProps<T>) {
  const {
    state,
    setPage,
    setLimit,
    setSearch,
    setSorting,
    pageSizeOptions: defaultPageSizeOptions,
  } = useTableState({
    initialState,
    pageSizeOptions,
  });

  const [searchInput, setSearchInput] = useState(state.search);
  const debouncedSearch = useDebounce(searchInput, 500);

  // Sync search input with URL state when it changes externally
  useEffect(() => {
    setSearchInput(state.search);
  }, [state.search]);

  // Update URL when debounced search changes
  useEffect(() => {
    if (debouncedSearch !== state.search) {
      setSearch(debouncedSearch);
    }
  }, [debouncedSearch, state.search, setSearch]);

  const { data, isLoading, isFetching, refetch } = useTableQuery<T>({
    fetchData,
    state,
  });

  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

  // Convert URL sort state to TanStack Table sorting state
  const sorting: SortingState = useMemo(() => {
    if (state.sort_by) {
      return [
        {
          id: state.sort_by,
          desc: state.sort_order === "desc",
        },
      ];
    }
    return [];
  }, [state.sort_by, state.sort_order]);

  const table = useReactTable({
    data: data?.data || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualSorting: true,
    manualPagination: true,
    pageCount: data ? Math.ceil(data.total / data.limit) : 0,
    state: {
      sorting,
      rowSelection: enableRowSelection ? rowSelection : undefined,
      columnVisibility: enableColumnVisibility ? columnVisibility : undefined,
    },
    onSortingChange: (updater) => {
      const newSorting = typeof updater === "function" ? updater(sorting) : updater;
      if (newSorting.length > 0) {
        const sort = newSorting[0];
        setSorting(sort.id, sort.desc ? "desc" : "asc");
      } else {
        setSorting(undefined, undefined);
      }
    },
    onRowSelectionChange: enableRowSelection ? setRowSelection : undefined,
    onColumnVisibilityChange: enableColumnVisibility ? setColumnVisibility : undefined,
    getRowId: getRowId as any,
    enableRowSelection: enableRowSelection,
  });

  const selectedRows = useMemo(() => {
    if (!enableRowSelection) return [];
    return table.getFilteredSelectedRowModel().rows.map((row) => row.original);
  }, [table, enableRowSelection, rowSelection]);

  const handleRefresh = () => {
    refetch();
  };

  const isInitialLoading = isLoading && !data;
  const isBackgroundRefetching = isFetching && !isLoading && data;

  return (
    <div className="space-y-4 px-6">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-8"
            />
          </div>
          {customFilters}
        </div>

        <div className="flex items-center gap-2">
          {enableColumnVisibility && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Settings2 className="h-4 w-4 mr-2" />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[200px]">
                <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => {
                    return (
                      <DropdownMenuCheckboxItem
                        key={column.id}
                        className="capitalize"
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) =>
                          column.toggleVisibility(!!value)
                        }
                      >
                        {column.id}
                      </DropdownMenuCheckboxItem>
                    );
                  })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isFetching}
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Bulk Actions */}
      {enableRowSelection && selectedRows.length > 0 && (
        <div className="flex items-center justify-between rounded-md border bg-muted/50 p-3">
          <span className="text-sm text-muted-foreground">
            {selectedRows.length} row(s) selected
          </span>
          {onBulkAction && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onBulkAction(selectedRows)}
            >
              {bulkActionLabel}
            </Button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {enableRowSelection && (
                  <TableHead className="w-12">
                    <Checkbox
                      checked={
                        table.getIsAllPageRowsSelected() ||
                        (table.getIsSomePageRowsSelected() && "indeterminate")
                      }
                      onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                      aria-label="Select all"
                    />
                  </TableHead>
                )}
                {enableExpandableRows && <TableHead className="w-12" />}
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isInitialLoading ? (
              <>
                {Array.from({ length: state.limit }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({
                      length: columns.length + (enableRowSelection ? 1 : 0) + (enableExpandableRows ? 1 : 0),
                    }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <>
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className={cn(
                      isBackgroundRefetching && "opacity-50",
                      expandedRows[row.id] && "bg-muted/50"
                    )}
                  >
                    {enableRowSelection && (
                      <TableCell>
                        <Checkbox
                          checked={row.getIsSelected()}
                          onCheckedChange={(value) => row.toggleSelected(!!value)}
                          aria-label="Select row"
                        />
                      </TableCell>
                    )}
                    {enableExpandableRows && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setExpandedRows((prev) => ({
                              ...prev,
                              [row.id]: !prev[row.id],
                            }))
                          }
                          className="h-8 w-8 p-0"
                        >
                          {expandedRows[row.id] ? "−" : "+"}
                        </Button>
                      </TableCell>
                    )}
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                  {enableExpandableRows && expandedRows[row.id] && renderExpandedRow && (
                    <TableRow>
                      <TableCell colSpan={columns.length + (enableRowSelection ? 1 : 0) + 1}>
                        {renderExpandedRow(row.original)}
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (enableRowSelection ? 1 : 0) + (enableExpandableRows ? 1 : 0)}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {data && (
        <ServerPagination
          page={data.page}
          limit={data.limit}
          total={data.total}
          onPageChange={setPage}
          onLimitChange={setLimit}
          pageSizeOptions={pageSizeOptions || defaultPageSizeOptions}
        />
      )}

      {/* Background refetch indicator */}
      {isBackgroundRefetching && (
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Refreshing...</span>
        </div>
      )}
    </div>
  );
}

