# Server-Driven Data Table - Implementation Guide

## Overview

This document explains how the reusable server-driven data table component system was built, its architecture, and how all the pieces work together.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Core Components](#core-components)
3. [State Management](#state-management)
4. [Data Fetching](#data-fetching)
5. [URL-Driven State](#url-driven-state)
6. [Key Features Implementation](#key-features-implementation)
7. [Folder Structure](#folder-structure)
8. [Usage Example](#usage-example)

---

## Architecture Overview

The implementation follows a **separation of concerns** principle with clear boundaries:

```
┌─────────────────────────────────────────────────────────┐
│                    User Interface                        │
│  (ServerDataTable + ServerPagination + Custom Filters) │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              State Management Layer                     │
│  (useTableState - URL sync + local state management)   │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              Data Fetching Layer                        │
│  (useTableQuery - TanStack Query integration)          │
└──────────────────────┬──────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────┐
│              Server API                                 │
│  (Next.js API routes - server-side logic)               │
└─────────────────────────────────────────────────────────┘
```

### Design Principles

1. **Prop-Driven**: All behavior is controlled via props, no hardcoded assumptions
2. **URL as Single Source of Truth**: Table state lives in URL query parameters
3. **Server-Side Everything**: Pagination, sorting, filtering happen on the server
4. **Reusable & Generic**: Works with any data type via TypeScript generics
5. **Separation of Concerns**: UI, state, data fetching, and API are separate layers

---

## Core Components

### 1. ServerDataTable Component

**Location**: `components/server-data-table.tsx`

**Purpose**: The main table component that orchestrates everything.

**Key Responsibilities**:
- Renders the table UI using TanStack Table
- Manages local UI state (row selection, column visibility, expanded rows)
- Integrates URL state management with `useTableState`
- Handles data fetching with `useTableQuery`
- Provides search, filters, column visibility, and bulk actions UI

**How It Works**:

```typescript
// 1. Get URL state and update functions
const { state, setPage, setLimit, setSearch, setSorting } = useTableState();

// 2. Debounce search input
const [searchInput, setSearchInput] = useState(state.search);
const debouncedSearch = useDebounce(searchInput, 500);

// 3. Sync debounced search to URL
useEffect(() => {
  if (debouncedSearch !== state.search) {
    setSearch(debouncedSearch);
  }
}, [debouncedSearch]);

// 4. Fetch data based on URL state
const { data, isLoading, isFetching } = useTableQuery({
  fetchData,
  state,
});

// 5. Configure TanStack Table
const table = useReactTable({
  data: data?.data || [],
  columns,
  manualSorting: true,  // Server-side sorting
  manualPagination: true, // Server-side pagination
  // ... other config
});
```

**Key Features**:
- **Debounced Search**: Local input state → debounced → URL state → API call
- **Loading States**: Distinguishes between initial load (`isLoading`) and background refetch (`isFetching`)
- **Row Selection**: Manages selected rows locally, exposes via `onBulkAction` prop
- **Column Visibility**: Uses TanStack Table's built-in column visibility
- **Expandable Rows**: Local state for expanded rows, custom render via `renderExpandedRow` prop

### 2. ServerPagination Component

**Location**: `components/server-pagination.tsx`

**Purpose**: Handles pagination UI and controls.

**Features**:
- Shows current page range (e.g., "Showing 1 to 10 of 150 results")
- Page size selector
- First/Previous/Next/Last navigation buttons
- Disabled states for boundary conditions

**How It Works**:
- Receives `page`, `limit`, `total` as props
- Calculates `totalPages = Math.ceil(total / limit)`
- Calls `onPageChange` and `onLimitChange` callbacks
- These callbacks update URL state via `useTableState`

### 3. UI Components (shadcn/ui)

**Location**: `components/ui/*`

**Purpose**: Reusable UI primitives built on Radix UI.

**Components Used**:
- `Button`: Styled button with variants
- `Input`: Search input field
- `Table`: Table structure (header, body, rows, cells)
- `Select`: Dropdown for filters and page size
- `Checkbox`: Row selection
- `DropdownMenu`: Column visibility menu
- `Skeleton`: Loading placeholders

---

## State Management

### URL State Hook (`useTableState`)

**Location**: `hooks/use-table-state.ts`

**Purpose**: Manages table state in URL query parameters.

**How It Works**:

```typescript
// 1. Read from URL
const searchParams = useSearchParams();
const state = useMemo(() => {
  return {
    page: parseInt(searchParams.get("page") || "1", 10),
    limit: parseInt(searchParams.get("limit") || "10", 10),
    search: searchParams.get("search") || "",
    sort_by: searchParams.get("sort_by") || undefined,
    sort_order: searchParams.get("sort_order") || undefined,
    // ... custom filters
  };
}, [searchParams]);

// 2. Write to URL
const updateState = (updates) => {
  const params = new URLSearchParams(searchParams.toString());
  // Update params...
  router.push(`${pathname}?${params.toString()}`);
};
```

**Key Features**:
- **Default Values**: Removes params when they match defaults (clean URLs)
- **Custom Filters**: Automatically handles any additional filter keys
- **Type Safety**: Full TypeScript support with `TableState` interface

**State Flow**:
```
User Action → setPage/setSearch/etc → updateState → URL Update → 
Router Navigation → searchParams Change → state Recalculation → 
Component Re-render → New Query → Data Refetch
```

### Debounced Search

**Location**: `hooks/use-debounce.ts`

**Purpose**: Prevents excessive API calls while typing.

**How It Works**:
```typescript
// User types → searchInput updates immediately (UI responsive)
// After 500ms of no typing → debouncedSearch updates
// debouncedSearch change → triggers URL update → API call
```

**Why Separate Input State?**
- Immediate UI feedback (no lag while typing)
- Reduced API calls (only calls after user stops typing)
- Better UX (smooth typing experience)

---

## Data Fetching

### TanStack Query Integration (`useTableQuery`)

**Location**: `hooks/use-table-query.ts`

**Purpose**: Handles server data fetching with caching and state management.

**How It Works**:

```typescript
export function useTableQuery<T>({ fetchData, state, enabled = true }) {
  return useQuery<TableResponse<T>>({
    queryKey: ["table-data", state],  // Cache key includes ALL state
    queryFn: () => fetchData(state),
    enabled,
    staleTime: 30000,  // Data fresh for 30s
    gcTime: 5 * 60 * 1000,  // Keep in cache for 5min
  });
}
```

**Key Features**:
- **Query Key Dependency**: `["table-data", state]` means any state change creates a new query
- **Automatic Refetching**: When URL state changes, query key changes → automatic refetch
- **Caching**: Previously fetched states are cached (e.g., going back to page 1)
- **Loading States**: `isLoading` (initial) vs `isFetching` (background)

**Query Key Strategy**:
```typescript
// Different states = different cache entries
["table-data", { page: 1, limit: 10, search: "" }]
["table-data", { page: 2, limit: 10, search: "" }]
["table-data", { page: 1, limit: 10, search: "john" }]

// Same state = cache hit (instant)
["table-data", { page: 1, limit: 10, search: "" }] // ← Cached!
```

---

## URL-Driven State

### Why URL State?

1. **Shareable Links**: Users can share filtered/sorted table states
2. **Browser Navigation**: Back/forward buttons work naturally
3. **Refresh Persistence**: Page refresh doesn't lose state
4. **Bookmarkable**: Users can bookmark specific table views
5. **Server-Side Rendering**: Can pre-render initial state from URL

### URL Parameter Structure

```
/users?page=2&limit=20&search=john&sort_by=name&sort_order=asc&status=Active&role=Admin
```

**Standard Params**:
- `page`: Current page number (default: 1)
- `limit`: Items per page (default: 10)
- `search`: Search query string
- `sort_by`: Column to sort by
- `sort_order`: "asc" or "desc"

**Custom Params**:
- Any additional filter keys (e.g., `status`, `role`)
- Automatically handled by `useTableState`

### State Synchronization Flow

```
┌─────────────┐
│ User Action │ (e.g., clicks page 2)
└──────┬──────┘
       │
       ▼
┌──────────────────┐
│ setPage(2)       │ (from useTableState)
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ updateState()    │ (updates URLSearchParams)
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ router.push()    │ (Next.js navigation)
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ URL Changes      │ (?page=2)
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ searchParams      │ (Next.js hook detects change)
│ Changes           │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ state Recalculates│ (useMemo dependency)
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ Query Key Changes │ (["table-data", newState])
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ TanStack Query    │ (automatic refetch)
│ Refetches         │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ Table Updates     │ (new data renders)
└───────────────────┘
```

---

## Key Features Implementation

### 1. Server-Side Pagination

**How It Works**:
- User clicks page → `setPage(page)` → URL updates → API called with new `page`
- Server returns: `{ data: [...], total: 150, page: 2, limit: 10 }`
- Table shows data for that page only
- Pagination component calculates total pages: `Math.ceil(total / limit)`

**Implementation**:
```typescript
// In API route
const startIndex = (state.page - 1) * state.limit;
const endIndex = startIndex + state.limit;
const paginatedData = filteredData.slice(startIndex, endIndex);
```

### 2. Server-Side Sorting

**How It Works**:
- User clicks column header → `setSorting(columnId, order)` → URL updates
- API receives `sort_by` and `sort_order` → sorts data server-side
- Returns sorted data for current page

**Implementation**:
```typescript
// In table component
onSortingChange: (updater) => {
  const newSorting = typeof updater === "function" ? updater(sorting) : updater;
  if (newSorting.length > 0) {
    const sort = newSorting[0];
    setSorting(sort.id, sort.desc ? "desc" : "asc");
  } else {
    setSorting(undefined, undefined);
  }
}
```

### 3. Debounced Search

**How It Works**:
- User types → `searchInput` updates (immediate UI feedback)
- After 500ms pause → `debouncedSearch` updates → URL updates → API call

**Implementation**:
```typescript
const [searchInput, setSearchInput] = useState(state.search);
const debouncedSearch = useDebounce(searchInput, 500);

useEffect(() => {
  if (debouncedSearch !== state.search) {
    setSearch(debouncedSearch);
  }
}, [debouncedSearch]);
```

### 4. Loading States

**Initial Loading** (`isLoading`):
- Shows skeleton loaders
- No data available yet
- Full opacity

**Background Refetching** (`isFetching && !isLoading`):
- Shows existing data (slightly faded)
- Shows "Refreshing..." indicator
- Data updates seamlessly when ready

**Implementation**:
```typescript
const isInitialLoading = isLoading && !data;
const isBackgroundRefetching = isFetching && !isLoading && data;

// In render
{isInitialLoading ? (
  <Skeleton /> // Full loading state
) : (
  <TableRow className={isBackgroundRefetching && "opacity-50"}>
    {/* Existing data */}
  </TableRow>
)}
```

### 5. Row Selection & Bulk Actions

**How It Works**:
- TanStack Table manages selection state locally
- `rowSelection` state tracks selected row IDs
- `getFilteredSelectedRowModel()` gets selected rows
- `onBulkAction` prop receives selected rows for processing

**Implementation**:
```typescript
const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

const table = useReactTable({
  // ...
  state: { rowSelection },
  onRowSelectionChange: setRowSelection,
});

const selectedRows = table.getFilteredSelectedRowModel().rows.map(r => r.original);
```

### 6. Column Visibility

**How It Works**:
- TanStack Table has built-in column visibility
- State stored locally (can be persisted to URL if needed)
- Dropdown menu toggles visibility

**Implementation**:
```typescript
const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});

const table = useReactTable({
  // ...
  state: { columnVisibility },
  onColumnVisibilityChange: setColumnVisibility,
});
```

### 7. Expandable Rows

**How It Works**:
- Local state tracks expanded row IDs
- Toggle button expands/collapses
- `renderExpandedRow` prop provides custom expanded content

**Implementation**:
```typescript
const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

// Toggle
onClick={() => setExpandedRows(prev => ({
  ...prev,
  [row.id]: !prev[row.id]
}))}

// Render
{expandedRows[row.id] && renderExpandedRow && (
  <TableRow>
    <TableCell colSpan={columns.length + 1}>
      {renderExpandedRow(row.original)}
    </TableCell>
  </TableRow>
)}
```

---

## Folder Structure

```
assessment/
├── app/
│   ├── api/
│   │   └── users/
│   │       └── route.ts          # Mock API endpoint
│   ├── users/
│   │   ├── page.tsx              # Example usage page
│   │   └── columns.tsx           # Column definitions
│   ├── layout.tsx                # Root layout with Providers
│   ├── page.tsx                  # Home page
│   └── globals.css               # Global styles + CSS variables
│
├── components/
│   ├── server-data-table.tsx     # Main table component
│   ├── server-pagination.tsx     # Pagination component
│   └── ui/                        # shadcn/ui components
│       ├── button.tsx
│       ├── input.tsx
│       ├── table.tsx
│       ├── select.tsx
│       ├── checkbox.tsx
│       ├── dropdown-menu.tsx
│       └── skeleton.tsx
│
├── hooks/
│   ├── use-table-state.ts         # URL state management
│   ├── use-table-query.ts         # TanStack Query hook
│   └── use-debounce.ts            # Debounce utility
│
├── lib/
│   ├── providers.tsx              # QueryClient provider
│   └── utils.ts                   # Utility functions (cn)
│
├── types/
│   └── table.ts                   # TypeScript types/interfaces
│
├── components.json                # shadcn/ui config
├── package.json                   # Dependencies
└── tsconfig.json                  # TypeScript config
```

**Why This Structure?**

- **Separation of Concerns**: Each layer has a single responsibility
- **Reusability**: Components can be used across different pages
- **Maintainability**: Easy to find and modify specific features
- **Scalability**: Easy to add new features without affecting existing code

---

## Usage Example

### Step 1: Define Columns

```typescript
// app/users/columns.tsx
export const columns: ColumnDef<User>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => (
      <Button onClick={() => column.toggleSorting()}>
        Name <ArrowUpDown />
      </Button>
    ),
  },
  // ... more columns
];
```

### Step 2: Create API Route

```typescript
// app/api/users/route.ts
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const state: TableState = {
    page: parseInt(searchParams.get("page") || "1", 10),
    limit: parseInt(searchParams.get("limit") || "10", 10),
    search: searchParams.get("search") || "",
    // ... extract other params
  };

  // Filter, sort, paginate data
  const response: TableResponse<User> = {
    data: paginatedData,
    total: filteredData.length,
    page: state.page,
    limit: state.limit,
  };

  return NextResponse.json(response);
}
```

### Step 3: Create Fetch Function

```typescript
// app/users/page.tsx
async function fetchUsers(state: TableState): Promise<TableResponse<User>> {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("limit", String(state.limit));
  // ... add other params

  const response = await fetch(`/api/users?${params.toString()}`);
  return response.json();
}
```

### Step 4: Use the Table

```typescript
// app/users/page.tsx
export default function UsersPage() {
  const { state, setFilter } = useTableState();

  const CustomFilters = () => (
    <Select
      value={state.status || "all"}
      onValueChange={(value) => setFilter("status", value === "all" ? undefined : value)}
    >
      {/* Options */}
    </Select>
  );

  return (
    <ServerDataTable<User>
      columns={columns}
      fetchData={fetchUsers}
      customFilters={<CustomFilters />}
      enableColumnVisibility={true}
      enableRowSelection={true}
      enableExpandableRows={true}
      getRowId={(row) => String(row.id)}
      renderExpandedRow={(row) => <div>Expanded content</div>}
      onBulkAction={(rows) => console.log(rows)}
    />
  );
}
```

### How It All Works Together

1. **Initial Load**: Page loads → URL has no params → defaults applied → API called → data renders
2. **User Searches**: Types "john" → debounced → URL updates → API called → filtered data renders
3. **User Sorts**: Clicks column → URL updates → API called → sorted data renders
4. **User Paginates**: Clicks page 2 → URL updates → API called → page 2 data renders
5. **User Filters**: Selects status → URL updates → API called → filtered data renders
6. **User Refreshes**: Page refresh → URL params read → same state → cached data or refetch

---

## Key Design Decisions

### 1. Why URL State Instead of Local State?

- **Shareability**: Users can share filtered views
- **Persistence**: State survives page refreshes
- **Browser Navigation**: Back/forward buttons work
- **SEO**: Can pre-render initial state server-side

### 2. Why Separate Search Input State?

- **UX**: Immediate feedback while typing (no lag)
- **Performance**: Reduces API calls (only calls after debounce)
- **Best Practice**: Common pattern for search inputs

### 3. Why TanStack Query?

- **Caching**: Automatic caching of previous states
- **Loading States**: Built-in loading/error states
- **Refetching**: Automatic refetch on query key changes
- **Background Updates**: Can show stale data while refetching

### 4. Why Server-Side Everything?

- **Performance**: Only loads current page data
- **Scalability**: Works with millions of records
- **Security**: Filtering/sorting logic on server
- **Consistency**: Same logic for all clients

### 5. Why Generic Component?

- **Reusability**: Works with any data type
- **Type Safety**: Full TypeScript support
- **Flexibility**: Customizable via props
- **Maintainability**: Single source of truth for table logic

---

## Extending the Component

### Adding New Features

1. **New Filter Type**: Add to `TableState` type → Update `useTableState` → Add to API route
2. **Export Functionality**: Add export button → Use `table.getFilteredRowModel()` → Generate CSV/Excel
3. **Column Visibility Persistence**: Store in URL params → Read/write in `useTableState`
4. **Advanced Filtering**: Create custom filter components → Pass via `customFilters` prop

### Best Practices

1. **Keep Components Generic**: Don't hardcode data-specific logic
2. **Type Everything**: Use TypeScript generics for type safety
3. **Separate Concerns**: UI, state, data fetching should be separate
4. **Test URL State**: Always test that URL params work correctly
5. **Handle Edge Cases**: Empty states, loading states, error states

---

## Conclusion

This implementation provides a production-ready, reusable server-driven table component that:

- ✅ Handles large datasets efficiently
- ✅ Preserves state across navigation and refreshes
- ✅ Provides excellent UX with loading states and debouncing
- ✅ Is fully customizable and extensible
- ✅ Follows React and Next.js best practices
- ✅ Has clean, maintainable code structure

The component can be easily reused across different pages with different data sources by simply providing different `columns`, `fetchData`, and `customFilters` props.

