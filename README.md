# Server-Driven Data Table Component

A production-ready, reusable server-driven data table component built with Next.js, React, TanStack Table, and TanStack Query. Features URL-driven state management, server-side pagination, sorting, filtering, and more.

## 🚀 Features

- ✅ **Server-Side Operations**: Pagination, sorting, and filtering handled on the server
- ✅ **URL-Driven State**: Table state persists in URL query parameters
- ✅ **Debounced Search**: Optimized search with 500ms debounce
- ✅ **Loading States**: Distinguishes between initial load and background refetching
- ✅ **Column Visibility**: Toggle columns on/off
- ✅ **Row Selection**: Select rows with bulk actions support
- ✅ **Expandable Rows**: Expand rows to show additional details
- ✅ **Custom Filters**: Pass custom filter components via props
- ✅ **TanStack Query**: Automatic caching and refetching
- ✅ **TypeScript**: Full type safety with generics
- ✅ **shadcn/ui**: Beautiful, accessible UI components

## 📦 Tech Stack

- **Next.js 16** (App Router)
- **React 19** + **TypeScript**
- **TanStack Table v8** - Table functionality
- **TanStack Query** - Data fetching and caching
- **shadcn/ui** - UI components
- **Tailwind CSS** - Styling
- **Radix UI** - Accessible primitives

## 🏃 Getting Started

### Installation

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the home page.

Navigate to [http://localhost:3000/users](http://localhost:3000/users) to see the example table implementation.

## 📚 Documentation

For detailed implementation guide, architecture explanation, and how everything works together, see:

**[IMPLEMENTATION.md](./IMPLEMENTATION.md)** - Comprehensive guide covering:
- Architecture overview
- Component breakdown
- State management flow
- Data fetching strategy
- URL-driven state implementation
- Feature-by-feature explanation
- Usage examples
- Extension guide

## 🎯 Quick Usage Example

```typescript
import { ServerDataTable } from "@/components/server-data-table";
import { columns } from "./columns";

async function fetchData(state: TableState) {
  const params = new URLSearchParams();
  params.set("page", String(state.page));
  params.set("limit", String(state.limit));
  // ... add other params
  
  const response = await fetch(`/api/data?${params.toString()}`);
  return response.json();
}

export default function MyPage() {
  return (
    <ServerDataTable
      columns={columns}
      fetchData={fetchData}
      enableColumnVisibility={true}
      enableRowSelection={true}
    />
  );
}
```

## 📁 Project Structure

```
├── app/
│   ├── api/users/          # Example API endpoint
│   ├── users/              # Example usage page
│   └── layout.tsx          # Root layout with providers
├── components/
│   ├── server-data-table.tsx    # Main table component
│   ├── server-pagination.tsx   # Pagination component
│   └── ui/                      # shadcn/ui components
├── hooks/
│   ├── use-table-state.ts       # URL state management
│   ├── use-table-query.ts       # TanStack Query hook
│   └── use-debounce.ts          # Debounce utility
├── lib/
│   ├── providers.tsx            # QueryClient provider
│   └── utils.ts                 # Utility functions
└── types/
    └── table.ts                 # TypeScript types
```

## 🔑 Key Concepts

### URL State Management
All table state (page, limit, search, sorting, filters) is stored in URL query parameters. This enables:
- Shareable links with specific table states
- Browser back/forward navigation
- State persistence on page refresh
- Server-side rendering support

### Server-Side Operations
All heavy operations happen on the server:
- **Pagination**: Only current page data is fetched
- **Sorting**: Server sorts the entire dataset
- **Filtering**: Server filters before pagination
- **Search**: Server searches across all fields

### TanStack Query Integration
- Query keys include full table state → automatic refetch on state change
- Caching prevents redundant API calls
- Background refetching shows stale data while updating

## 🛠️ Customization

The component is fully customizable via props:
- `columns`: Define your table columns
- `fetchData`: Provide your data fetching function
- `customFilters`: Pass custom filter components
- `enableColumnVisibility`: Toggle column visibility feature
- `enableRowSelection`: Enable row selection
- `enableExpandableRows`: Enable expandable rows
- `renderExpandedRow`: Custom expanded row content
- `onBulkAction`: Handle bulk actions
- `pageSizeOptions`: Customize page size options

## 📖 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [TanStack Table Documentation](https://tanstack.com/table/latest)
- [TanStack Query Documentation](https://tanstack.com/query/latest)
- [shadcn/ui Documentation](https://ui.shadcn.com)

## 📝 License

This project is created for assessment purposes.
